<?php

/*
 * Tienda en línea DASTI (equivalente a las variables de server/.env del API Node).
 */
return [
    // Mercado Pago Checkout Pro
    'mp_access_token' => env('MP_ACCESS_TOKEN', ''),
    'mp_webhook_secret' => env('MP_WEBHOOK_SECRET', ''),
    'mp_api' => env('MP_API_URL', 'https://api.mercadopago.com'),

    // URL pública del sitio (back_urls / enlaces en correos) y del API (notification_url)
    'public_site_url' => rtrim((string) (env('PUBLIC_SITE_URL') ?: env('FRONTEND_ORIGIN') ?: 'http://localhost:5173'), '/'),
    'public_api_url' => rtrim((string) env('PUBLIC_API_URL', ''), '/'),

    // Panel /admin/tienda
    'admin_password' => env('STORE_ADMIN_PASSWORD', ''),
    'admin_secret' => env('STORE_ADMIN_SECRET', ''),

    // Correo de DASTI que recibe avisos (formulario de contacto y pedidos pagados)
    'mail_to' => env('MAIL_TO', ''),

    /*
     * ¿El servidor puede enviar correos a clientes (códigos de verificación /
     * recuperar contraseña)? Igual que en Node: sólo con SMTP configurado.
     * Se puede forzar con STORE_MAIL_ENABLED=true|false.
     */
    'mail_enabled' => env('STORE_MAIL_ENABLED') !== null
        ? filter_var(env('STORE_MAIL_ENABLED'), FILTER_VALIDATE_BOOLEAN)
        : (env('MAIL_MAILER') === 'smtp' && (string) env('MAIL_HOST', '') !== ''),

    // Rutas de los JSON del API Node para `php artisan store:import-json`
    'import_dir' => env('STORE_IMPORT_DIR', base_path('../server/data')),
];
