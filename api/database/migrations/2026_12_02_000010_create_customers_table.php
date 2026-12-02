<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('customers', function (Blueprint $table) {
            $table->string('id', 40)->primary(); // CL-XXXXXXXXXXXX
            $table->string('name', 100);
            $table->string('email', 120)->unique();
            $table->string('phone', 30)->default('');
            $table->string('password')->nullable();
            // Contraseñas importadas del API Node (scrypt + sal); se migran a bcrypt al iniciar sesión.
            $table->string('legacy_salt', 64)->nullable();
            $table->string('legacy_hash', 128)->nullable();
            $table->timestamp('email_verified_at', 3)->nullable();
            // Códigos de 6 dígitos (hash SHA-256, 15 min, 5 intentos)
            $table->string('verify_code_hash', 64)->nullable();
            $table->timestamp('verify_code_expires_at', 3)->nullable();
            $table->unsignedTinyInteger('verify_code_tries')->default(0);
            $table->string('reset_code_hash', 64)->nullable();
            $table->timestamp('reset_code_expires_at', 3)->nullable();
            $table->unsignedTinyInteger('reset_code_tries')->default(0);
            $table->timestamp('created_at', 3)->nullable();
            $table->timestamp('updated_at', 3)->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('customers');
    }
};
