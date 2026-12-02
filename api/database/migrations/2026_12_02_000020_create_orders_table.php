<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->string('id', 40)->primary(); // DST-XXXXXXXX-XXXX
            $table->string('key', 64);
            $table->string('status', 30)->index();
            $table->string('account_id', 40)->nullable();
            $table->string('customer_email', 120)->default('')->index();
            $table->json('customer');
            $table->json('billing')->nullable();
            $table->json('shipping_request')->nullable();
            $table->json('breakdown');
            $table->json('payment')->nullable();
            $table->json('fulfillment')->nullable();
            $table->string('preference_id', 120)->nullable();
            $table->timestamp('created_at', 3)->nullable()->index();
            $table->timestamp('updated_at', 3)->nullable();

            $table->foreign('account_id')->references('id')->on('customers')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('orders');
    }
};
