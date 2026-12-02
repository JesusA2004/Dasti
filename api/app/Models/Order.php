<?php

namespace App\Models;

use App\Support\Js;
use Illuminate\Database\Eloquent\Model;

/**
 * Pedido de la tienda. `toDocument()` devuelve exactamente la forma JSON del API Node.
 */
class Order extends Model
{
    public $incrementing = false;

    protected $keyType = 'string';

    protected $dateFormat = 'Y-m-d H:i:s.v';

    protected $guarded = [];

    protected function casts(): array
    {
        return [
            'customer' => 'array',
            'billing' => 'array',
            'shipping_request' => 'array',
            'breakdown' => 'array',
            'payment' => 'array',
            'fulfillment' => 'array',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public const PAID = ['approved', 'review'];

    public static function newId(): string
    {
        $ms = (int) floor(microtime(true) * 1000);

        return 'DST-'.strtoupper(base_convert((string) $ms, 10, 36)).'-'.strtoupper(bin2hex(random_bytes(2)));
    }

    /** Pedido completo (como se guardaba en store-orders.json). */
    public function toDocument(bool $withKey = true): array
    {
        $doc = [
            'id' => $this->id,
            'key' => $this->key,
            'status' => $this->status,
            'createdAt' => Js::iso($this->created_at),
            'updatedAt' => Js::iso($this->updated_at),
            'accountId' => $this->account_id,
            'customer' => $this->customer,
            'billing' => $this->billing,
            'shippingRequest' => $this->shipping_request,
            'breakdown' => $this->breakdown,
            'payment' => $this->payment,
        ];
        if ($this->fulfillment !== null) {
            $doc['fulfillment'] = $this->fulfillment;
        }
        if ($this->preference_id !== null) {
            $doc['preferenceId'] = $this->preference_id;
        }
        if (! $withKey) {
            unset($doc['key']);
        }

        return $doc;
    }

    /** Crea/actualiza desde un documento JSON del API Node (importación). */
    public static function fromDocument(array $o): self
    {
        $order = self::find($o['id']) ?? new self(['id' => $o['id']]);
        $order->timestamps = false;
        $order->fill([
            'key' => (string) ($o['key'] ?? bin2hex(random_bytes(12))),
            'status' => (string) ($o['status'] ?? 'pending'),
            'account_id' => $o['accountId'] ?? null,
            'customer_email' => strtolower((string) ($o['customer']['email'] ?? '')),
            'customer' => $o['customer'] ?? [],
            'billing' => $o['billing'] ?? ['mode' => 'ticket'],
            'shipping_request' => $o['shippingRequest'] ?? null,
            'breakdown' => $o['breakdown'] ?? [],
            'payment' => $o['payment'] ?? null,
            'fulfillment' => $o['fulfillment'] ?? null,
            'preference_id' => $o['preferenceId'] ?? null,
            'created_at' => Js::parseIso($o['createdAt'] ?? null) ?? now(),
            'updated_at' => Js::parseIso($o['updatedAt'] ?? null) ?? now(),
        ]);

        return $order;
    }
}
