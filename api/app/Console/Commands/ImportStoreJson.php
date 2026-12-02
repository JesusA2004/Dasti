<?php

namespace App\Console\Commands;

use App\Models\Customer;
use App\Models\Order;
use App\Services\Store\SettingsRepository;
use App\Support\Js;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Importa los datos del API Node (server/data/*.json) a MariaDB. Idempotente:
 * actualiza por id, así que se puede correr varias veces.
 */
class ImportStoreJson extends Command
{
    protected $signature = 'store:import-json
        {--dir= : Carpeta con store-config.json, store-orders.json y store-customers.json (por defecto ../server/data)}
        {--skip-config : No importar la configuración}';

    protected $description = 'Importa configuración, clientes y pedidos de la tienda desde los JSON del API Node';

    public function handle(SettingsRepository $settings): int
    {
        $dir = rtrim($this->option('dir') ?: config('store.import_dir'), '/'.DIRECTORY_SEPARATOR);
        if (! is_dir($dir)) {
            $this->warn("No existe la carpeta {$dir}; nada que importar.");

            return self::SUCCESS;
        }

        $read = function (string $file) use ($dir) {
            $path = $dir.DIRECTORY_SEPARATOR.$file;
            if (! is_file($path)) {
                return null;
            }
            $data = json_decode((string) file_get_contents($path), true);
            if (! is_array($data)) {
                $this->error("{$file}: JSON inválido, se omite.");

                return null;
            }

            return $data;
        };

        DB::transaction(function () use ($read, $settings) {
            if (! $this->option('skip-config') && ($cfg = $read('store-config.json'))) {
                $settings->replace($cfg);
                $this->info('Configuración importada (updatedAt '.($cfg['updatedAt'] ?? 'null').').');
            }

            $customers = $read('store-customers.json') ?? [];
            foreach ($customers as $c) {
                if (empty($c['id']) || empty($c['email'])) {
                    continue;
                }
                $email = strtolower($c['email']);
                $model = Customer::find($c['id']) ?? Customer::where('email', $email)->first() ?? new Customer;
                $model->timestamps = false;
                $model->forceFill([
                    'id' => $model->exists ? $model->id : $c['id'],
                    'name' => (string) ($c['name'] ?? ''),
                    'email' => $email,
                    'phone' => (string) ($c['phone'] ?? ''),
                    // Contraseña scrypt del API Node: se valida y migra a bcrypt en el primer inicio de sesión
                    'legacy_salt' => $model->password ? null : ($c['salt'] ?? null),
                    'legacy_hash' => $model->password ? null : ($c['passHash'] ?? null),
                    'email_verified_at' => ! empty($c['emailVerified']) ? ($model->email_verified_at ?? Js::parseIso($c['createdAt'] ?? null) ?? now()) : null,
                    'created_at' => Js::parseIso($c['createdAt'] ?? null) ?? now(),
                    'updated_at' => now(),
                ])->save();
            }
            $this->info(count($customers).' cliente(s) procesados.');

            $orders = $read('store-orders.json') ?? [];
            $known = Customer::pluck('id')->flip();
            foreach ($orders as $o) {
                if (empty($o['id'])) {
                    continue;
                }
                if (! empty($o['accountId']) && ! isset($known[$o['accountId']])) {
                    $o['accountId'] = null; // la cuenta ya no existe
                }
                Order::fromDocument($o)->save();
            }
            $this->info(count($orders).' pedido(s) procesados.');
        });

        return self::SUCCESS;
    }
}
