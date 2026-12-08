<script setup lang="ts">
import { ref } from 'vue'
import { ArrowUpRight } from '@lucide/vue'
import { photos, type PhotoKey } from '@/data/photos'
import { serviceCategories } from '@/data/services'
import { useGsap } from '@/composables/useGsap'

/**
 * Servicios como índice tipográfico: un renglón enorme por área, separados
 * por líneas finas. Sin tarjetas.
 * - Escritorio: la foto y la descripción del área activa viven en su propia
 *   columna fija a la derecha (nunca encima del texto). Se activa al pasar
 *   el cursor o con el teclado; si no, avanza con el scroll.
 * - Celular: renglón con su foto chica a la derecha.
 */
const root = ref<HTMLElement>()
const active = ref(0)

const PHOTO: Record<string, PhotoKey> = {
  '01': 'desarrolloEscritorio',
  '02': 'escritorioLuz',
  '03': 'redAccessPoint',
  '04': 'equipoTrabajando',
  '05': 'panelReportes',
  '06': 'presentacion',
  '07': 'puntoDeVenta',
}
const SHORT: Record<string, string> = {
  '01': 'Software y web',
  '02': 'Correo',
  '03': 'Redes y WiFi',
  '04': 'Equipos',
  '05': 'Automatización',
  '06': 'Asesoría',
  '07': 'Punto de venta',
}
const rows = serviceCategories.map((c) => ({
  key: c.number,
  name: SHORT[c.number] ?? c.title,
  desc: c.desc,
  photo: photos[PHOTO[c.number] ?? 'oficinaLuz'],
  href: `/servicios#cat-${c.number}`,
}))

useGsap(root, ({ gsap, ScrollTrigger, isDesktop }) => {
  root.value!.querySelectorAll<HTMLElement>('.si-name').forEach((el, i) => {
    gsap.fromTo(
      el,
      { yPercent: 60, opacity: 0 },
      { yPercent: 0, opacity: 1, duration: 0.9, ease: 'power3.out', delay: (i % 3) * 0.05, scrollTrigger: { trigger: el, start: 'top 92%' } },
    )
  })
  // Sin cursor encima, el renglón activo sigue al scroll (también en celular)
  root.value!.querySelectorAll<HTMLElement>('.si-row').forEach((row, i) => {
    ScrollTrigger.create({ trigger: row, start: isDesktop ? 'top 55%' : 'top 60%', end: isDesktop ? 'bottom 55%' : 'bottom 60%', onToggle: (st) => st.isActive && (active.value = i) })
  })
})
</script>

<template>
  <section ref="root" class="si" aria-labelledby="si-title">
    <div class="shell">
      <div class="si-head">
        <h2 id="si-title" class="si-title">Lo que hacemos</h2>
        <p class="si-lead">Contrata una sola cosa o todas juntas. Siempre hablas con las mismas personas.</p>
      </div>

      <div class="si-grid">
        <ul class="si-list">
          <li v-for="(r, i) in rows" :key="r.key" class="si-row" :class="{ 'is-active': active === i }" @pointerenter="active = i">
            <RouterLink :to="r.href" class="si-link" @focus="active = i">
              <span class="si-name-clip"><span class="si-name">{{ r.name }}</span></span>
              <img class="si-thumb" :src="r.photo.src" alt="" loading="lazy" width="160" height="120" />
              <ArrowUpRight class="si-arrow" :size="26" aria-hidden="true" />
              <span class="si-desc-m">{{ r.desc }}</span>
            </RouterLink>
          </li>
        </ul>

        <aside class="si-preview" aria-hidden="true">
          <div class="si-sticky">
            <div class="si-photo">
              <img
                v-for="(r, i) in rows"
                :key="r.key"
                :src="r.photo.src"
                :srcset="r.photo.srcset"
                sizes="30vw"
                alt=""
                loading="lazy"
                :class="{ 'is-shown': active === i }"
              />
            </div>
            <p class="si-desc">{{ rows[active]?.desc }}</p>
          </div>
        </aside>
      </div>

      <RouterLink to="/servicios" class="si-more">Ver todos los servicios a detalle</RouterLink>
    </div>
  </section>
</template>

<style scoped>
.si { position: relative; background: #fff; color: #000; padding-block: clamp(80px, 12vw, 170px); }
:global([data-theme='dark'] .si) { background: var(--c-paper); color: var(--c-fg); }

.si-head { display: grid; gap: 1rem; margin-bottom: clamp(32px, 5vw, 64px); }
@media (min-width: 1024px) { .si-head { grid-template-columns: 1fr 1fr; align-items: end; } }
.si-title { font-family: var(--font-display); font-weight: 600; font-size: clamp(1.1rem, 0.9rem + 0.6vw, 1.5rem); letter-spacing: -0.01em; }
.si-lead { max-width: 38ch; font-size: 1.05rem; line-height: 1.5; color: var(--c-fg-2); }

.si-grid { display: grid; gap: 40px; }
.si-list { border-top: 1px solid currentColor; }
.si-row { border-bottom: 1px solid color-mix(in srgb, currentColor 20%, transparent); }
.si-link {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 6px 20px;
  padding-block: clamp(12px, 1.4vw, 20px);
  outline-offset: -2px;
}
.si-name-clip { display: block; overflow: hidden; padding-bottom: 0.06em; }
.si-name {
  display: block;
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(2rem, 0.8rem + 4vw, 4.6rem);
  line-height: 1.02;
  letter-spacing: -0.055em;
  transition: color 0.35s ease, transform 0.5s var(--ease-out);
}
.si-arrow { transition: transform 0.4s var(--ease-out), opacity 0.3s; opacity: 0.25; }
.si-thumb, .si-desc-m { display: none; }

.si-preview { display: none; }

@media (min-width: 1024px) {
  .si-grid { grid-template-columns: minmax(0, 1fr) minmax(280px, 30%); gap: clamp(40px, 5vw, 88px); }
  .si-preview { display: block; }
  .si-sticky { position: sticky; top: calc(var(--nav-h) + 32px); }
  .si-photo { position: relative; aspect-ratio: 4 / 5; overflow: hidden; border-radius: 4px; background: #eee; }
  .si-photo img {
    position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover;
    opacity: 0; transform: scale(1.08);
    transition: opacity 0.5s ease, transform 1.2s var(--ease-out);
  }
  .si-photo img.is-shown { opacity: 1; transform: scale(1); }
  .si-desc { margin-top: 16px; max-width: 34ch; font-size: 1rem; line-height: 1.5; color: var(--c-fg-2); min-height: 4.5em; }
  .si-name { color: color-mix(in srgb, currentColor 24%, transparent); }
  .si-row.is-active .si-name { color: inherit; transform: translateX(10px); }
  .si-row.is-active .si-arrow { opacity: 1; transform: rotate(45deg); color: var(--c-accent); }
}

/* Angosto: foto chica y descripción bajo cada renglón */
@media (max-width: 1023px) {
  .si-thumb { display: block; grid-column: 2; grid-row: 1 / span 2; width: clamp(72px, 20vw, 140px); aspect-ratio: 4 / 3; object-fit: cover; border-radius: 4px; }
  .si-arrow { display: none; }
  .si-desc-m { display: block; grid-column: 1; font-size: 0.95rem; line-height: 1.45; color: var(--c-fg-2); }
  /* Igual que en escritorio: el renglón que pasa por en medio se enciende */
  .si-name, .si-desc-m { transition: color 0.35s ease, opacity 0.35s ease, transform 0.5s var(--ease-out); }
  .si-row:not(.is-active) .si-name { color: color-mix(in srgb, currentColor 28%, transparent); }
  .si-row:not(.is-active) .si-desc-m { opacity: 0.45; }
  .si-row.is-active .si-name { transform: translateX(6px); }
  .si-thumb { transition: transform 0.6s var(--ease-out), filter 0.4s ease; transform: scale(0.88); filter: grayscale(1); }
  .si-row.is-active .si-thumb { transform: scale(1); filter: none; }
}

.si-more {
  display: inline-flex;
  margin-top: clamp(28px, 4vw, 48px);
  min-height: 44px;
  align-items: center;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 6px;
  text-decoration-thickness: 1.5px;
}
.si-more:hover { color: var(--c-accent); }
@media (prefers-reduced-motion: reduce) { .si-photo img, .si-name { transition: none; } }
</style>
