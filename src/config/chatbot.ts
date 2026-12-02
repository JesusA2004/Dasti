/**
 * CHATBOT DE DASTI · conexión
 * ------------------------------------------------------------------
 * El botón del asistente (abajo a la derecha, junto a WhatsApp y «subir»)
 * ya está listo. Para conectar tu chatbot elige UNA forma:
 *
 * 1) mode: 'iframe'  → pon la URL de tu chatbot en `iframeUrl`.
 *    Se abre en un panel animado del sitio (se carga sólo al abrirlo).
 *
 * 2) mode: 'script'  → tu proveedor te da un <script> con su propio botón/ventana.
 *    Pon su URL en `scriptSrc` y, si expone una función para abrirlo,
 *    escríbela en `openGlobal` (p. ej. 'MiChat.open'). El script se carga
 *    la primera vez que alguien toca el botón (no hace lento el sitio).
 *
 * 3) mode: 'event'   → tu código escucha `window.addEventListener('dasti:chatbot', …)`
 *    y abre el chat como quieras.
 *
 * Mientras `iframeUrl`/`scriptSrc` estén vacíos, el panel muestra un mensaje
 * amable y el acceso a WhatsApp.
 */
export interface ChatbotConfig {
  /** Muestra u oculta el botón del asistente. */
  enabled: boolean
  mode: 'iframe' | 'script' | 'event'
  /** Nombre que ve el visitante. */
  name: string
  /** Frase corta en la burbuja de bienvenida (se muestra una vez por visita). */
  greeting: string
  iframeUrl: string
  scriptSrc: string
  /** Ruta de la función global que abre el chat, p. ej. 'MiChat.open'. */
  openGlobal: string
}

export const CHATBOT_CONFIG: ChatbotConfig = {
  enabled: true,
  mode: 'iframe',
  name: 'Asistente DASTI',
  greeting: '¿Tienes dudas? Pregúntame.',
  iframeUrl: '',
  scriptSrc: '',
  openGlobal: '',
}
