# DASTI — Dirección artística y sistema de diseño

> Rama `redesign/dasti-premium-web`. Este documento es la referencia única del
> rediseño: cualquier componente nuevo o refinado debe seguirlo.

## 1. Concepto: «Precisión aplicada»

DASTI diseña, implementa y administra tecnología para empresas. El sitio debe
sentirse como un **plano técnico bien ejecutado**: exacto, sobrio, con detalles
que sólo nota quien sabe mirar. La personalidad no viene de la decoración sino
de la **composición, la tipografía y el movimiento con intención**.

Referencias conceptuales (no copiar): la contención de Linear, la narrativa por
scroll de Apple, los diagramas de infraestructura de Vercel, la explicación
visual de Stripe y la fuerza editorial de Instrument.

> **Corrección del cliente (2 dic 2026):** los puntitos de estado, las etiquetas
> tipo «En operación / Online / Status» y el verde de «sistema activo» se ven
> MUY de IA. Queda prohibido. El sitio habla como una persona a un dueño de
> negocio: frases claras, nada de jerga de consola. Sí queremos **animaciones
> vivas**: cosas que se mueven solas con calma (líneas que fluyen, piezas que
> se acomodan, la tarjeta que gira) y que **responden al scroll** de la página.

> **Segunda corrección del cliente:** «no me lo dejes pelón sin imágenes»,
> «más imágenes, más colores, algo natural». El sitio usa **fotografía real**
> (producto DASTI) y **fotografía de ambiente con luz natural** en todas las
> páginas, y una **paleta natural cálida** (crema, madera, hoja, sol, coral,
> cielo) además del azul DASTI. Ver §3 y §8.

**Tres ideas que lo hacen reconocible**

1. **Diagramas vivos.** Lo que DASTI conecta (software, redes, correo, equipos,
   automatización) se dibuja como un sistema SVG que se traza al hacer scroll.
   Sustituye a las fotos de stock y a las partículas genéricas.
2. **Lenguaje humano.** Etiquetas cortas y comprensibles («Tu página web»,
   «Correo con tu dominio», «Internet en toda la oficina»). *Geist Mono* sólo
   para números de paso o precios, nunca para simular consolas, códigos de
   sistema (SYS-01, NODE, v1.0) ni estados.
3. **Objeto real en 3D.** La tarjeta NFC — producto físico real — se presenta
   como un render 3D (Three.js, carga diferida) que gira, se desarma en capas
   y explica cómo funciona.

## 2. Qué NO hacemos (anti‑patrones de IA)

- Fotos de stock recortadas / genéricas (Unsplash). Sin imágenes ficticias de proyectos.
- Orbes luminosos, gradientes morado‑azul, neón, partículas por todas partes.
- Glassmorphism indiscriminado; tarjetas dentro de tarjetas; bento en cada sección.
- Palabras coloreadas o en serif itálica dentro de titulares.
- Eyebrow encima de cada título. Iconos en círculos de color sin propósito.
- Radios enormes (máx. `--r-xl` 24px en paneles; `--r-stage` en bloques).
- Animaciones en bucle sin significado. Scroll secuestrado. Cursor personalizado.
- Textos vacíos («lleva tu negocio al siguiente nivel», «soluciones innovadoras»).
- Puntos verdes parpadeantes, «En operación», «Online», «Status: OK», «Uptime»,
  latencias, IDs de nodo, pseudo‑terminales o dashboards falsos con métricas.
- Jerga técnica sin traducir al beneficio («roaming», «SPF/DKIM» sólo si se
  explica en una frase sencilla).
- Inventar clientes, cifras, testimonios, certificaciones o proyectos.

## 3. Color

> **Cuarta corrección del cliente (8 dic 2026):** «no me convencen tantos colores
> pastel dentro del núcleo de DASTI; debería ser más azul, blanco y negro, o un
> azul pastel nada más». En las páginas de DASTI los tokens de área (`wood`,
> `leaf`, `sun`, `coral`, `basil`) ahora son **variaciones de azul, índigo
> discreto y tinta**. La paleta natural cálida sólo vive dentro de
> `.palette-natural` (página de tarjetas NFC). Las tablas de abajo describen los
> valores naturales de esa clase.
>
> **Aliados con identidad propia.** Cada página `/alianzas/<slug>` y su tarjeta
> se pintan con la marca del aliado (`theme` en `src/data/alliances.ts`,
> `brandStyle()` en `allyLook.ts`), no con la de DASTI: Nexora marino y dorado
> (Instrument Serif); Krea Lab marino, verde agua y crema de su logotipo
> (Outfit, portada marina); Mova crema, vino, mostaza, naranja y rosa de su
> logotipo (Fraunces suave, orilla de toldo). Nunca decir «grupo DASTI»: son
> «aliados de DASTI». Una sola nota «fotografías ilustrativas» por página.

> **Tercera corrección del cliente:** «algo bonito, ligero, fácil de usar y de
> entender; por defecto modo claro». El sitio abre **siempre en claro**; el
> oscuro sólo si el visitante lo elige (se guarda en `localStorage`).
> Los bloques de contraste ya no son casi negros: son **azul DASTI profundo**.

| Token | Claro | Oscuro | Rol |
|---|---|---|---|
| `paper` | #FFFFFF | #0B1428 | Fondo de página |
| `paper-2` | #F3F7FD | #0F1A31 | Fondo alterno (azul muy claro) / pie de página |
| `surface` | #FFFFFF | #13203B | Paneles |
| `sky` | #E6F0FF | #16284A | Bandas suaves |
| `ink` | #123C8F | #13306E | Bloques de contraste (azul DASTI profundo, no negro) |
| `ink-2` | #1A4BAA | #1A3C82 | Paneles sobre ink |
| `fg` / `fg-2` / `fg-3` | #0F1B33 / #46536A / #66738A | #ECF2FF / #B3C2DE / #8A9BBB | Texto |
| `accent` | #2563EB | #5B8EFF (botón: #2F6DF2) | Azul DASTI (del logotipo). CTA, estados activos |

**Modo oscuro «Noche azul»** (corrección del cliente: «el modo dark está horrible»):
azul marino profundo, nunca negro; las superficies suben en luminosidad; los
tonos de área se aclaran (madera #FFA15C, hoja #3FD0BE, sol #F7C04A, coral
#FF8AA8) y sus fondos `*-soft` son azules teñidos (sin cafés ni olivas). Las
bandas de área reciben una luz muy suave de su color; las fotos se atenúan un
poco (`brightness .88`). Contraste AA verificado para fg/fg-2/fg-3 y tonos.

**Colores por área** (utilidades Tailwind `bg-*/text-*`, tono / fondo pastel):

| Token | Claro | Uso |
|---|---|---|
| `accent` / `sky-soft` | #2563EB / #EAF2FF | Desarrollo digital |
| `coral` / `coral-soft` | #DB3F67 / #FFEAF0 | Comunicación empresarial (correo) |
| `leaf` / `leaf-soft` | #0E8F84 / #E2F6F3 | Infraestructura y conectividad |
| `wood` / `wood-soft` | #E0661B / #FFF1E6 | Equipos y soporte; madera de los soportes NFC |
| `sun` / `sun-soft` | #C98306 / #FFF5DA | Automatización e integración |
| `fg-2` + `paper-2` | — | Asesoramiento y estrategia (neutro) |
| `basil` / `basil-soft` | #3B7A1E / #EEF5E4 (oscuro #A3D977 / #172B33) | Punto de venta y lealtad |

Cada área de servicio conserva **su color en todo el sitio** (pestañas, figuras,
fondos suaves de sección, chips). Los fondos `*-soft` se usan como bandas de
sección para alternar ritmo; el texto siempre en `fg` sobre ellos. Nunca como
"punto de estado". El hoja (`leaf`) es ilustrativo, no significa "en línea".

Regla: el azul es **señal**, no decoración. Una sección nunca tiene más de dos
elementos en `accent`. **No se usa verde** como indicador de estado (sólo el
botón de WhatsApp conserva su verde de marca).

**Área 07 · Punto de venta y lealtad.** Sistemas de punto de venta (servicio
vigente) para restaurantes, ferreterías, tiendas y otros negocios de mostrador,
más el programa de lealtad, que **todavía no existe**: siempre se rotula
«Próximamente» (`comingSoon` en `services.ts`), con borde punteado, sin botón
de cotizar y fuera de los conteos de servicios; su llamada a la acción es
«Quiero saber cuando esté listo» (WhatsApp). Diagramas: `PosVisual.vue`
(/servicios, restaurante: tableta, ticket que se imprime, corte de caja,
tarjeta de sellos) y `home/visuals/VisualPos.vue` (inicio, ferretería: búsqueda
por código, existencias, ticket). Sin precios, cifras ni integraciones
inventadas. El verde albahaca es color de área, no indicador de estado.

## 4. Tipografía

- **Geist** (300–700): interfaz, cuerpo y titulares. Titulares 600 con tracking
  negativo (`.display-1/2/3`, `.title-4`).
- **Geist Mono** (400–600): anotaciones técnicas (`.annot`, `.mono`, `.eyebrow`).
- Énfasis dentro de titulares: `.serif` = misma familia en peso 300 y tono
  atenuado (ya no es serif itálica). Usar en máximo una frase por titular.
- **Instrument Serif** queda reservada a la identidad de aliados (`.serif-classic`, Nexora).

Jerarquía: `display-1` (hero) → `display-2` (apertura de sección) →
`display-3` (subsección) → `title-4` (elemento) → `lead` → cuerpo 16–17px.

> **Corrección del cliente:** «poco más grandes las letras». La escala de lectura
> subió ~7%: cuerpo 17px, `text-xs/sm/base/lg` redefinidos dentro de `<main>`
> (la navegación conserva la suya), `.lead`, `.display-*`, `.title-*`, chips,
> etiquetas de formulario y anotaciones. Texto de lectura ≥ 0.9rem; leyendas ≥ 0.8rem.

## 5. Espacio, retícula y superficies

- Contenedor `.shell` (máx. 1360px) y `.shell-narrow` (980px).
- Ritmo vertical: `.section` (76–148px) para momentos de impacto, `.section-sm` para zonas tranquilas.
- Retícula de 12 columnas en escritorio; 1 columna en móvil con 16px de margen.
- Superficies: `.panel` / `.panel-ink` (borde 1px + relleno sólido). Sombras sólo
  `--shadow-soft` / `--shadow-float`, nunca combinadas con glow.
- Bordes: hairlines `--c-line` como divisores editoriales (`.hairline`), `.crop-marks` para marcos técnicos.
- Radios: `--r-xs` 6 · `--r-sm` 10 · `--r-md` 14 · `--r-lg` 18 · `--r-xl` 24 · `--r-stage` 14–26.

## 6. Componentes base

- **Botones** (`.btn` + `.btn-ink | -accent | -line | -light | -ghost-ink | -wa`): radio 12px,
  flecha que se desliza al hover (la antigua `.btn-orb` ya no es un círculo). Mínimo 48px de alto (44px en `.btn-sm`).
- **Formularios** (`.field`, `.field-label`): radio 12px, foco con anillo `accent-soft`.
  Errores en texto, junto al campo, con `aria-describedby`.
- **Enlaces**: `.u-line` (subrayado que entra desde la izquierda) y `.link-u`.
- **Chips** (`.chip`): radio 8px; sólo para metadatos, no como decoración.

## 7. Movimiento

| Herramienta | Uso |
|---|---|
| `v-reveal` | Entradas simples (up, fade, clip, image) con un único IntersectionObserver |
| CSS / `<Transition>` | Microinteracciones, estados, transición de página |
| `useGsap()` | Scroll storytelling, trazado SVG, secuencias. Carga diferida, `gsap.context` revertido al desmontar |
| `@vueuse/motion` | Instalado; ya no se registra globalmente (ahorra ~13 KB gzip). Para usarlo en un componente: `import { vMotion } from '@vueuse/motion'` |
| Three.js (`NfcCard3D`, `ServicesOrbit3D`) | Tarjeta NFC (flota y una luz se desliza sobre el laminado) y, en el cierre de la home, «tu empresa al centro» con las seis áreas en órbita (gira con el scroll). Import dinámico al acercarse; sólo escritorio con puntero fino; SVG estático en móvil / movimiento reducido |
| `AmbientField` | Motas pequeñas y translúcidas que flotan despacio (canvas 2D, DPR ≤1.5, pausa fuera de pantalla). Sólo en aperturas: hero de inicio, servicios, productos, NFC, nosotros, proyectos, alianzas y cierre. Nunca como indicador de estado |
| `CountUp` | Cifras reales que cuentan al entrar (6 áreas, 14 servicios, 3 formas de atención) |

Curvas: `--ease-out` (0.22,1,0.36,1) para entradas, `--ease-spring` para
selecciones. Duraciones: 150–250ms microinteracciones, 600–1100ms entradas.

Reglas: sólo `transform` y `opacity` (y `stroke-dashoffset` en SVG); se
permiten **animaciones ambientales continuas y tranquilas** (flujo por las
líneas de un diagrama, ligera flotación, giro de la tarjeta) que se pausan
fuera de pantalla; además, los elementos se mueven **con el scroll**
(parallax moderado, trazos que se dibujan, piezas que se ensamblan); alternar secciones de impacto con
secciones tranquilas; `prefers-reduced-motion` → estado final sin movimiento;
efectos costosos (3D, parallax, magnetismo) sólo con `pointer: fine` y ≥1024px,
con alternativa estática en móvil; el contenido y los CTA son visibles aunque
falle el JS de animación.

## 8. Imágenes

Catálogo único en `src/data/photos.ts`, componente `<SitePhoto photo="..." />`
(srcset, lazy, aspect-ratio reservado, entrada suave).

- **Reales DASTI** (prioridad): `nfcSoportes`, `nfcRedes` (tarjetas en soportes de madera).
- **Ambiente** (Unsplash, licencia libre): oficinas con luz natural, equipos
  planeando, router/red, pagos con tarjeta, punto de venta, escritorios con
  plantas. Son ilustrativas: nunca se presentan como clientes o proyectos.
- Presentación: rectángulos completos con radio suave (`--r-lg`), encuadre
  generoso, sin máscaras con formas, blobs ni recortes caprichosos; pueden ir
  a sangre en bandas anchas. Combinar foto + diagrama dibujado (la foto da
  calidez, el diagrama explica).
- Catálogo de diseños NFC: `/img/products/nfc/catalogo`, texturas en `/img/products/nfc/3d`.

**Recursos que DASTI debe aportar para completar el portafolio:** capturas
autorizadas (con datos ocultos) de sistemas desarrollados, fotografías reales
de instalaciones de red/equipo, fotografías del producto NFC físico y del
soporte de madera, imagen Open Graph 1200×630 (`/img/og-dasti.jpg`).

## 9. Accesibilidad y responsive

Contraste AA mínimo, foco visible (`:focus-visible`), navegación completa por
teclado (menús, configurador, catálogo, visor 3D con controles alternativos),
`aria-live` para cambios de contenido, objetivos táctiles ≥44px, sin scroll
horizontal en 360px. Breakpoints Tailwind: `sm` 640 · `md` 768 · `lg` 1024 · `xl` 1280.


## 12. Formas de pago (texto público)

Sólo esto, sin nombrar procesadores de pago: **compra en línea** con tarjeta,
**terminal** en Morelos, **transferencia** a todo México y **efectivo** en
Morelos. Precios finales con IVA incluido; la comisión de cobro la absorbe
DASTI y nunca se muestra. Factura (CFDI) bajo solicitud o ticket de compra.

## 13. SEO y responsive

- Títulos, descripciones e imágenes OG por ruta en `src/data/seo.ts` (fuente
  única). Título general: «DASTI | Desarrollo y Aplicación de Soluciones en TI».
- `scripts/seo-pages.mjs` (tras `vite build`) escribe `dist/<ruta>/index.html`
  con su `<head>` propio y regenera `sitemap.xml`: WhatsApp/Facebook/LinkedIn
  no ejecutan JS. `public/.htaccess` sirve esas páginas en Apache.
- Imágenes OG 1200×630 en `public/img/og/` (general, servicios, NFC).
- Un solo `h1` por página, `h2` descriptivos, `alt` en español en toda imagen.
- Pantallas grandes/TV: la fuente raíz escala a partir de 1800px (17→29px) y
  `.shell` está en rem, así que todo crece proporcionalmente. Evitar `max-width`
  en px dentro de las páginas.
- Servicios de TI son el protagonista; NFC es un producto entre otros.
