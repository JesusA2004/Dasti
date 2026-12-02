<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Fila única (id = 1) con la configuración JSON de la tienda. */
class StoreSetting extends Model
{
    public $incrementing = false;

    public $timestamps = false;

    protected $dateFormat = 'Y-m-d H:i:s.v';

    protected $guarded = [];

    protected function casts(): array
    {
        return ['config' => 'array', 'updated_at' => 'datetime'];
    }
}
