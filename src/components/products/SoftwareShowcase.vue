<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowUpRight, Check, Scale } from '@lucide/vue'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import { softwareProducts } from '@/data/softwareProducts'
import { buildWhatsAppUrl } from '@/config/contact'

/**
 * Sistemas listos de DASTI (control de asistencia, RH, escolar).
 * Una lista a la izquierda y, a la derecha, una pantalla de ejemplo hecha en
 * HTML (datos ficticios, rotulados) con lo que incluye cada sistema.
 */
const active = ref(0)
const p = computed(() => softwareProducts[active.value]!)

const statusKind = (v: string) => {
  const s = v.toLowerCase()
  if (['a tiempo', 'autorizada', 'pagado'].includes(s)) return 'ok'
  if (['retardo', 'pendiente', 'por autorizar'].includes(s)) return 'warn'
  return 'info'
}

const onKey = (e: KeyboardEvent) => {
  const n = softwareProducts.length
  if (e.key === 'ArrowDown' || e.key === 'ArrowRight') active.value = (active.value + 1) % n
  else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') active.value = (active.value - 1 + n) % n
  else return
  e.preventDefault()
  ;(document.getElementById(`sw-tab-${softwareProducts[active.value]!.slug}`) as HTMLElement | null)?.focus()
}
</script>

<template>
  <div class="grid gap-8 lg:grid-cols-12 lg:gap-12">
    <!-- Lista de sistemas -->
    <div class="lg:col-span-4" role="tablist" aria-label="Sistemas listos" aria-orientation="vertical" @keydown="onKey">
      <button
        v-for="(s, i) in softwareProducts"
        :id="`sw-tab-${s.slug}`"
        :key="s.slug"
        type="button"
        role="tab"
        class="sw-tab"
        :class="{ 'is-active': i === active }"
        :aria-selected="i === active"
        :aria-controls="`sw-panel`"
        :tabindex="i === active ? 0 : -1"
        @click="active = i"
      >
        <span class="block text-[1.18rem] font-semibold tracking-[-0.015em] text-fg">{{ s.name }}</span>
        <span class="mt-1 block text-[0.98rem] leading-snug text-fg-2">{{ s.tagline }}</span>
        <span v-if="s.highlight" class="sw-flag">Reforma laboral 2027</span>
      </button>
    </div>

    <!-- Detalle -->
    <div id="sw-panel" role="tabpanel" :aria-labelledby="`sw-tab-${p.slug}`" class="lg:col-span-8">
      <Transition name="sw" mode="out-in">
        <div :key="p.slug">
          <!-- Pantalla de ejemplo -->
          <figure class="screen" :aria-label="`Pantalla de ejemplo: ${p.screen.title}`">
            <div class="screen-bar" aria-hidden="true">
              <span /><span /><span />
              <p>{{ p.name }}</p>
            </div>
            <div class="screen-body">
              <p class="text-[1.02rem] font-semibold text-fg">{{ p.screen.title }}</p>
              <table class="mt-3 w-full text-left text-[0.95rem]">
                <thead>
                  <tr>
                    <th v-for="c in p.screen.columns" :key="c" scope="col">{{ c }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(r, ri) in p.screen.rows" :key="ri" :style="{ '--i': ri }">
                    <td v-for="(cell, ci) in r" :key="ci">
                      <span v-if="ci === p.screen.statusCol" class="st" :class="`st--${statusKind(cell)}`">{{ cell }}</span>
                      <template v-else>{{ cell }}</template>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <figcaption class="screen-cap">Pantalla de ejemplo con datos ficticios.</figcaption>
          </figure>

          <p class="mt-7 max-w-2xl text-[1.06rem] leading-relaxed text-fg">{{ p.desc }}</p>
          <p class="mt-2 text-[0.98rem] text-fg-2"><span class="font-medium text-fg">Para:</span> {{ p.forWho }}</p>

          <aside v-if="p.highlight" class="reform mt-6" aria-label="Reforma laboral">
            <Scale :size="20" class="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
            <div>
              <p class="font-semibold text-fg">{{ p.highlight.title }}</p>
              <p class="mt-1 text-[0.98rem] leading-relaxed text-fg-2">{{ p.highlight.text }}</p>
            </div>
          </aside>

          <ul class="mt-6 grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
            <li v-for="m in p.modules" :key="m" class="flex items-start gap-2.5 text-[0.99rem] leading-snug text-fg-2">
              <Check :size="17" class="mt-0.5 shrink-0 text-accent" aria-hidden="true" /> {{ m }}
            </li>
          </ul>

          <div class="mt-8 flex flex-col gap-3 min-[460px]:flex-row min-[460px]:flex-wrap">
            <a :href="buildWhatsAppUrl(p.whatsapp)" target="_blank" rel="noopener noreferrer" class="btn btn-black">
              <span class="flex items-center gap-2.5"><WhatsAppIcon :size="16" /> Pedir una demostración</span>
            </a>
            <RouterLink to="/cotizador#q-software" class="btn btn-line">
              Cotizar
              <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </RouterLink>
          </div>
          <p class="mt-4 text-[0.9rem] text-fg-3">Lo instalamos y lo ajustamos a tu forma de trabajar. El precio depende de usuarios, sedes y ajustes.</p>
        </div>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.sw-tab {
  position: relative;
  display: block;
  width: 100%;
  text-align: left;
  padding: 1.1rem 1.1rem 1.1rem 1.25rem;
  border-left: 2px solid var(--c-line-2);
  cursor: pointer;
  transition: background-color 0.25s ease, border-color 0.25s ease;
}
.sw-tab + .sw-tab { margin-top: 0.25rem; }
.sw-tab:hover { background: var(--c-paper-2); }
.sw-tab.is-active { border-color: var(--c-fg); background: transparent; }
.sw-tab::after {
  content: '';
  position: absolute;
  left: -2px;
  top: 0;
  bottom: 0;
  width: 2px;
  background: var(--c-accent);
  transform: scaleY(0);
  transform-origin: top;
  transition: transform 0.5s var(--ease-out);
}
.sw-tab.is-active::after { transform: scaleY(1); }
.sw-tab:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 2px; }
.sw-flag {
  display: inline-block;
  margin-top: 0.6rem;
  padding: 0.18rem 0.55rem;
  border-radius: 6px;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--c-ink);
  background: var(--c-surface);
  border: 1px solid var(--c-line-2);
}
[data-theme="dark"] .sw-flag { color: var(--c-fg); }

.screen {
  margin: 0;
  border: 1px solid var(--c-line-2);
  border-radius: 8px;
  background: var(--c-surface);
  overflow: hidden;
}
.screen-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0.6rem 0.9rem;
  background: var(--c-paper-2);
  border-bottom: 1px solid var(--c-line);
}
.screen-bar span { width: 9px; height: 9px; border-radius: 999px; background: var(--c-line-2); }
.screen-bar p { margin-left: 0.6rem; font-size: 0.85rem; font-weight: 500; color: var(--c-fg-2); }
.screen-body { padding: 1.1rem 1.2rem 0.6rem; overflow-x: auto; }
.screen-body th {
  padding: 0.5rem 0.6rem 0.5rem 0;
  font-size: 0.82rem;
  font-weight: 500;
  color: var(--c-fg-3);
  border-bottom: 1px solid var(--c-line-2);
  white-space: nowrap;
}
.screen-body td {
  padding: 0.65rem 0.6rem 0.65rem 0;
  color: var(--c-fg);
  border-bottom: 1px solid var(--c-line);
  white-space: nowrap;
}
.screen-body tr:last-child td { border-bottom: 0; }
/* Las filas entran una tras otra al cambiar de sistema */
.screen-body tbody tr { animation: sw-row 0.55s var(--ease-out) both; animation-delay: calc(0.12s + var(--i, 0) * 70ms); }
@keyframes sw-row { from { opacity: 0; transform: translate3d(0, 10px, 0); } }
.screen-cap { padding: 0.5rem 1.2rem 0.8rem; font-size: 0.8rem; color: var(--c-fg-3); }

/* Estados: azul, tinta y gris (sin verde de «sistema activo») */
.st { display: inline-block; padding: 0.12rem 0.5rem; border-radius: 6px; font-size: 0.84rem; font-weight: 500; }
.st--ok { color: var(--c-ink); background: var(--c-sky-soft); }
.st--warn { color: #8A4B00; background: #FFF1DC; }
.st--info { color: var(--c-fg-2); background: var(--c-paper-2); }
[data-theme="dark"] .st--ok { color: var(--c-fg); }
[data-theme="dark"] .st--warn { color: #FFD29A; background: #3A2A14; }

.reform {
  display: flex;
  gap: 0.85rem;
  padding: 1rem 0 1rem 1.15rem;
  border-left: 2px solid var(--c-accent);
}

.sw-enter-active, .sw-leave-active { transition: opacity 0.25s ease, transform 0.35s var(--ease-out); }
.sw-enter-from { opacity: 0; transform: translate3d(0, 8px, 0); }
.sw-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .screen-body tbody tr { animation: none; }
  .sw-tab::after { transition: none; }
}
</style>
