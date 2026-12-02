<?php

namespace App\Exceptions;

use RuntimeException;

/** Error con mensaje para el cliente (equivale a `throw new Error(msg)` en Node → 400). */
class StoreError extends RuntimeException
{
    public function __construct(string $message, public readonly int $status = 400)
    {
        parent::__construct($message);
    }
}
