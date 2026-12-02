# API DASTI (Laravel)

Backend del sitio DASTI: formulario de contacto y tienda en línea (catálogo, cotización,
Mercado Pago Checkout Pro, cuentas de clientes, seguimiento de pedidos y panel `/admin/tienda`).

Reemplaza al API Node/Express de `server/` con **los mismos contratos HTTP** (rutas, métodos,
cuerpos, respuestas `{ ok, message, … }`, códigos de estado y mensajes en español), así que el
frontend Vue (`src/services/storeApi.ts`, `src/stores/*.ts`, `ContactSection.vue`) funciona sin cambios.

- Laravel 13 · PHP 8.3+ · MariaDB 10.6+ (probado con 11.4)
- Sesiones de clientes con **Laravel Sanctum** (tokens Bearer de 30 días)
- Sin colas ni cron: todo se procesa en la petición

## Estructura

```
api/
├── app/
│   ├── Console/Commands/ImportStoreJson.php   php artisan store:import-json
│   ├── Http/Controllers/ContactController.php  POST /api/contact
│   ├── Http/Controllers/Store/                 StoreController (público), AccountController, AdminController
│   ├── Http/Middleware/                        ForceJson, RequireCustomer, RequireAdmin, BodyLimit, NoStore
│   ├── Mail/PlainMessage.php                   correo de texto (+HTML) para todos los avisos
│   ├── Models/                                 Customer, Order, StoreSetting
│   ├── Services/Store/                         Pricing, Coupons, Billing, ConfigValidator, OrderPresenter,
│   │                                           OrderService, MercadoPago, StoreMailer, CodeService, AdminToken, Defaults
│   └── Support/Js.php                          utilidades con la semántica de JS del API original
├── config/store.php                            variables de la tienda
├── database/migrations, database/seeders       esquema y configuración inicial
├── routes/api.php                              todas las rutas /api
└── tests/Feature                               pruebas PHPUnit
```

## Instalación (desarrollo, WAMP)

```bash
cd api
composer install
cp .env.example .env          # y completa DB_*, STORE_ADMIN_PASSWORD, etc.
php artisan key:generate
php artisan migrate           # crea las tablas
php artisan db:seed           # configuración inicial de la tienda (no sobrescribe si ya existe)
php artisan store:import-json # opcional: importa ../server/data/*.json del API Node
php artisan serve --port=8000
```

Con Vite (`npm run dev` en la raíz) el proxy `/api` de `vite.config.ts` apunta a `http://127.0.0.1:8000`.

> En WAMP el usuario `dasti_store` no tiene permiso `DROP`: usa `php artisan migrate`
> (no `migrate:fresh`). Las tablas usan InnoDB (`DB_ENGINE`, por defecto `InnoDB`).

### Base de datos

| Tabla | Contenido |
|---|---|
| `store_settings` | Una fila (`id = 1`) con toda la configuración JSON (productos, envíos, zonas, pagos, cupones). `config.updatedAt` se usa para detectar ediciones simultáneas (409). |
| `orders` | Pedidos `DST-XXXXXXXX-XXXX` con llave, estado, cuenta (FK opcional), `customer_email` indexado y columnas JSON (`customer`, `billing`, `shipping_request`, `breakdown`, `payment`, `fulfillment`). |
| `customers` | Clientes `CL-XXXXXXXXXXXX` (correo único, contraseña bcrypt, `email_verified_at`, códigos de verificación y recuperación con hash SHA‑256, 15 min, 5 intentos). |
| `personal_access_tokens` | Tokens Sanctum de clientes (`tokenable_id` de texto). |
| `cache`, `cache_locks` | Contadores de los límites de peticiones. |

### Importar datos del API Node

`php artisan store:import-json [--dir=../server/data] [--skip-config]`

Idempotente (actualiza por id). Importa `store-config.json`, `store-customers.json` y
`store-orders.json` si existen. Las contraseñas de clientes del API Node (scrypt) se conservan:
se validan en el primer inicio de sesión y se migran a bcrypt automáticamente.

## Variables de entorno

Todas están documentadas en `.env.example`. Las principales:

| Variable | Uso |
|---|---|
| `DB_*` | Conexión MariaDB |
| `MAIL_MAILER`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_SCHEME`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME` | SMTP (equivalen a `SMTP_*` y `MAIL_FROM` del API Node). En desarrollo `MAIL_MAILER=log`. |
| `MAIL_TO` | Buzón de DASTI (contacto y pedidos pagados) |
| `STORE_MAIL_ENABLED` | Fuerza si se pueden enviar códigos a clientes (por defecto: sólo con SMTP) |
| `FRONTEND_ORIGIN` | Orígenes CORS extra (coma). `localhost:5180` y `5173` siempre permitidos |
| `PUBLIC_SITE_URL` | URL del sitio para regresar de Mercado Pago y enlaces en correos |
| `PUBLIC_API_URL` | URL pública para el webhook (`…/api/store/webhook`) |
| `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` | Mercado Pago Checkout Pro y firma `x-signature` de webhooks |
| `STORE_ADMIN_PASSWORD`, `STORE_ADMIN_SECRET` | Panel `/admin/tienda` (sesión firmada de 12 h) |

## Endpoints

| Método | Ruta | Notas |
|---|---|---|
| POST | `/api/contact` | Honeypot `website_url`, 10 por 15 min |
| GET | `/api/store/config` | Catálogo y reglas públicas (sin secretos) |
| POST | `/api/store/quote` | Desglose calculado en servidor (con cupón / sesión opcional) |
| POST | `/api/store/checkout` | Crea pedido + preferencia de Mercado Pago |
| GET | `/api/store/orders/{id}?k=` | Estado del pedido (consulta el pago en MP si no está aprobado) |
| POST | `/api/store/track` | Rastreo con número de pedido + correo |
| POST | `/api/store/webhook` | Notificaciones de Mercado Pago |
| POST | `/api/store/account/register` · `login` | Devuelven token Bearer |
| GET/PUT | `/api/store/account/me` | Perfil; cambiar contraseña cierra las demás sesiones |
| POST | `/api/store/account/verify/send` · `verify` | Código de 6 dígitos |
| POST | `/api/store/account/password/forgot` · `reset` | Misma respuesta exista o no la cuenta |
| GET | `/api/store/account/orders` | Pedidos de la cuenta |
| POST | `/api/store/admin/login` | `{ password }` → token de 12 h |
| GET/PUT | `/api/store/admin/config` | PUT responde 409 si `updatedAt` no es el vigente |
| GET | `/api/store/admin/orders` · `customers` | |
| PATCH | `/api/store/admin/orders/{id}/fulfillment` | Estado de seguimiento + historial + aviso al cliente |

Todos los errores de `/api` son JSON (`{ ok: false, message }`), incluso 404, 405 y 500.

## Pruebas

```bash
php artisan test    # SQLite en memoria; no toca MariaDB ni envía correos
```

## Despliegue en Apache / WAMP

La raíz pública de Laravel es `api/public`. Nunca expongas `api/` completo (contiene `.env`).

**Opción A — subdominio (recomendada):** `api.dasti.cloud` → `DocumentRoot …/Dasti/api/public`
con `AllowOverride All` (el `.htaccess` de Laravel ya enruta todo a `index.php`). En el frontend
habría que apuntar las llamadas a ese dominio, por lo que es más simple la opción B.

**Opción B — mismo dominio bajo `/api` (sin cambios en el frontend):** el sitio Vue compilado
(`dist/`) vive en la raíz y Apache manda `/api/*` a Laravel con un alias:

```apache
# httpd-vhosts.conf (VirtualHost de dasti.cloud)
DocumentRoot "C:/wamp64/www/Dasti/dist"
Alias /api "C:/wamp64/www/Dasti/api/public"
<Directory "C:/wamp64/www/Dasti/api/public">
    AllowOverride All
    Require all granted
</Directory>
```

En `api/public/.htaccess` añade `RewriteBase /api/` después de `RewriteEngine On` y en `api/.env`
pon `API_PREFIX=` (vacío): con el alias, Laravel ya toma `/api` como ruta base y ve `/store/...`.

Si no puedes editar el VirtualHost (hosting compartido), en el `.htaccess` de la raíz del sitio
(junto a `index.html`) agrega, **antes** de la regla de fallback de la SPA (aquí se deja `API_PREFIX=api`,
el valor por defecto):

```apache
RewriteEngine On
# API Laravel
RewriteRule ^api/(.*)$ api/public/index.php [L,QSA]
# SPA de Vue
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^ index.html [L]
```

(en ese caso el árbol `api/` queda dentro del sitio: bloquea el acceso directo con
`RewriteRule ^api/(?!public/index\.php) - [F]` o, mejor, coloca `api/` fuera del DocumentRoot.)

Pasos en el servidor:

```bash
composer install --no-dev --optimize-autoloader
php artisan key:generate        # sólo la primera vez
php artisan migrate --force
php artisan db:seed --force     # sólo la primera vez
php artisan config:cache && php artisan route:cache
```

- `APP_ENV=production`, `APP_DEBUG=false`, `MAIL_MAILER=smtp`.
- `storage/` y `bootstrap/cache/` deben poder escribirse por Apache.
- Configura en Mercado Pago el webhook `https://dasti.cloud/api/store/webhook` y su clave en `MP_WEBHOOK_SECRET`.
- **No se requiere cron ni worker de colas.** El webhook responde de inmediato y procesa el pago
  al terminar la respuesta; además, `GET /api/store/orders/{id}` consulta el pago en Mercado Pago
  si el webhook no llegó.
