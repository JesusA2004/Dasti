<?php

namespace Database\Seeders;

use App\Models\StoreSetting;
use App\Services\Store\Defaults;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Configuración inicial de la tienda (productos, envíos, zonas, pagos y el
     * cupón de ejemplo BIENVENIDA10 apagado). No sobrescribe una configuración existente.
     */
    public function run(): void
    {
        if (! StoreSetting::find(1)) {
            StoreSetting::create(['id' => 1, 'config' => Defaults::config(), 'updated_at' => null]);
            $this->command?->info('Configuración inicial de la tienda creada.');
        } else {
            $this->command?->info('La configuración de la tienda ya existe; no se modificó.');
        }
    }
}
