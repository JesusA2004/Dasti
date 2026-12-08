<?php

namespace App\Services\Store;

use App\Models\StoreSetting;
use App\Support\Js;
use Illuminate\Support\Facades\DB;

/** Lectura/escritura de la configuración (equivale a storage.getConfig/saveConfig). */
class SettingsRepository
{
    public function get(): array
    {
        $row = StoreSetting::find(1);
        if ($row) {
            $cfg = $row->config;
            // Configuraciones guardadas antes del cotizador: se completan con los
            // precios sugeridos (sólo en memoria; se guardan con el siguiente cambio).
            $cfg['quoter'] = QuoterCatalog::merge($cfg['quoter'] ?? null);

            return $cfg;
        }
        $initial = Defaults::config();
        StoreSetting::create(['id' => 1, 'config' => $initial, 'updated_at' => null]);

        return $initial;
    }

    /** Guarda y sella `updatedAt` (ISO). Devuelve la configuración guardada. */
    public function save(array $cfg): array
    {
        $cfg['updatedAt'] = Js::nowIso();
        DB::transaction(function () use ($cfg) {
            StoreSetting::updateOrCreate(['id' => 1], ['config' => $cfg, 'updated_at' => Js::parseIso($cfg['updatedAt'])]);
        });

        return $cfg;
    }

    /** Reemplaza la configuración tal cual (importación), conservando su updatedAt. */
    public function replace(array $cfg): void
    {
        StoreSetting::updateOrCreate(['id' => 1], ['config' => $cfg, 'updated_at' => Js::parseIso($cfg['updatedAt'] ?? null)]);
    }
}
