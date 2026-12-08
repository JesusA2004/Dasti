<script setup lang="ts">
/**
 * Pantalla de un proyecto dentro de una ventana de navegador.
 * - Sitios: captura real que se desplaza despacio cuando está activa.
 * - Sistemas: pantalla ilustrativa hecha en HTML (datos de ejemplo) cuyos
 *   renglones se animan al activarse. No son capturas de sistemas reales.
 */
defineProps<{
  kind: 'web' | 'inventario' | 'pos' | 'nfc' | 'lealtad' | 'uniformes'
  url: string
  shot?: { src: string; srcset: string; alt: string }
  on: boolean
}>()

const inventory = [
  { name: 'Tornillo para madera 1/4"', qty: '320 pzas', pct: 86 },
  { name: 'Cinta de aislar negra', qty: '48 pzas', pct: 42 },
  { name: 'Brocha de 2 pulgadas', qty: '6 pzas', pct: 9, low: true },
  { name: 'Pintura vinílica 4 L', qty: '22 cubetas', pct: 58 },
  { name: 'Lija de agua #220', qty: '140 hojas', pct: 70 },
  { name: 'Silicón transparente', qty: '12 tubos', pct: 24 },
]
const posItems = [
  { name: 'Café americano', price: 38 },
  { name: 'Pan de elote', price: 42 },
  { name: 'Agua mineral', price: 25 },
]
const nfcOptions = ['WhatsApp', 'Reseñas en Google', 'Menú digital', 'Instagram']
const uniforms = [
  { who: 'Personal de turno A', item: 'Camisa · M', state: 'Entregado' },
  { who: 'Personal de turno B', item: 'Pantalón · 32', state: 'Entregado' },
  { who: 'Nuevo ingreso', item: 'Chamarra · G', state: 'Por entregar' },
  { who: 'Personal de almacén', item: 'Botas · 27', state: 'Reponer' },
  { who: 'Supervisión', item: 'Chaleco · M', state: 'Entregado' },
  { who: 'Personal de turno C', item: 'Gorra · Única', state: 'Por entregar' },
]
</script>

<template>
  <div class="ws" :class="{ 'is-on': on }">
    <div class="ws-bar" aria-hidden="true"><i /><i /><i /><span>{{ url }}</span></div>
    <div class="ws-body">
      <!-- Sitio real -->
      <img v-if="kind === 'web' && shot" class="ws-shot" :src="shot.src" :srcset="shot.srcset" sizes="(min-width: 1024px) 55vw, 92vw" :alt="shot.alt" loading="lazy" />

      <!-- Inventario -->
      <div v-else-if="kind === 'inventario'" class="ws-app">
        <p class="ws-h">Existencias <small>Ferretería de ejemplo</small></p>
        <ul class="ws-rows">
          <li v-for="(r, i) in inventory" :key="r.name" :style="{ '--i': i }">
            <span class="ws-name">{{ r.name }}</span>
            <span class="ws-bar2"><b :style="{ '--w': `${r.pct}%` }" :class="{ low: r.low }" /></span>
            <span class="ws-qty">{{ r.qty }}</span>
            <span v-if="r.low" class="ws-tag ws-tag--alert">Pedir más</span>
          </li>
        </ul>
      </div>

      <!-- Punto de venta -->
      <div v-else-if="kind === 'pos'" class="ws-app ws-pos">
        <div class="ws-keys">
          <span v-for="(k, i) in ['Café', 'Pan', 'Agua', 'Jugo', 'Té', 'Galleta']" :key="k" :style="{ '--i': i }">{{ k }}</span>
        </div>
        <div class="ws-ticket">
          <p class="ws-h">Ticket</p>
          <ul class="ws-rows">
            <li v-for="(it, i) in posItems" :key="it.name" :style="{ '--i': i }">
              <span class="ws-name">{{ it.name }}</span><span class="ws-qty">${{ it.price }}</span>
            </li>
          </ul>
          <p class="ws-total"><span>Total</span><b>$105</b></p>
          <span class="ws-pay">Cobrar</span>
        </div>
      </div>

      <!-- Tarjetas NFC -->
      <div v-else-if="kind === 'nfc'" class="ws-app ws-nfc">
        <div>
          <p class="ws-h">Tu tarjeta lleva a…</p>
          <ul class="ws-rows">
            <li v-for="(o, i) in nfcOptions" :key="o" :style="{ '--i': i }" :class="{ sel: i === 0 }">
              <span class="ws-radio" /><span class="ws-name">{{ o }}</span>
            </li>
          </ul>
          <p class="ws-note">Cámbialo cuando quieras, sin reimprimir.</p>
        </div>
        <div class="ws-phone" aria-hidden="true">
          <span class="ws-wave" /><span class="ws-wave" />
          <span class="ws-phone-in">WhatsApp</span>
        </div>
      </div>

      <!-- Lealtad -->
      <div v-else-if="kind === 'lealtad'" class="ws-app ws-loyal">
        <p class="ws-h">Cliente frecuente <small>Cafetería de ejemplo</small></p>
        <div class="ws-stamps">
          <span v-for="n in 10" :key="n" :class="{ full: n <= 8 }" :style="{ '--i': n }" />
        </div>
        <p class="ws-note">8 de 10 visitas. A la décima, el café va por la casa.</p>
        <div class="ws-points"><span>Puntos</span><b>1,240</b></div>
      </div>

      <!-- Uniformes (SIESA) -->
      <div v-else class="ws-app">
        <p class="ws-h">Entregas de uniformes</p>
        <ul class="ws-rows">
          <li v-for="(u, i) in uniforms" :key="u.who" :style="{ '--i': i }">
            <span class="ws-name">{{ u.who }}</span>
            <span class="ws-qty">{{ u.item }}</span>
            <span class="ws-tag" :class="{ 'ws-tag--ok': u.state === 'Entregado', 'ws-tag--alert': u.state === 'Reponer' }">{{ u.state }}</span>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ws {
  position: relative;
  width: 100%;
  border-radius: 10px;
  overflow: hidden;
  background: #fff;
  border: 1px solid rgba(0, 0, 0, 0.12);
  box-shadow: 0 40px 80px -50px rgba(0, 0, 0, 0.45);
}
.ws-bar { display: flex; align-items: center; gap: 6px; height: 34px; padding-inline: 12px; border-bottom: 1px solid rgba(0, 0, 0, 0.08); background: #fafafa; }
.ws-bar i { width: 9px; height: 9px; border-radius: 50%; background: #d4d4d4; }
.ws-bar span { margin-left: 10px; font-size: 0.78rem; color: #6b7280; }
.ws-body { position: relative; aspect-ratio: 16 / 10; overflow: hidden; color: #111; }

.ws-shot { width: 100%; height: 100%; object-fit: cover; object-position: 50% 0%; }
.ws.is-on .ws-shot { animation: ws-scroll 9s ease-in-out 0.6s both; }
@keyframes ws-scroll { to { object-position: 50% 100%; } }

.ws-app { position: absolute; inset: 0; padding: clamp(14px, 2.2vw, 28px); font-size: clamp(0.72rem, 0.6rem + 0.35vw, 0.95rem); }
.ws-h { font-weight: 650; font-size: 1.15em; letter-spacing: -0.01em; display: flex; gap: 10px; align-items: baseline; }
.ws-h small { font-weight: 400; color: #6b7280; font-size: 0.8em; }
.ws-rows { margin-top: 0.9em; display: grid; }
.ws-rows li {
  display: flex; align-items: center; gap: 12px;
  padding-block: 0.7em; border-bottom: 1px solid rgba(0, 0, 0, 0.08);
  opacity: 0; transform: translateY(10px);
  transition: opacity 0.45s ease, transform 0.6s var(--ease-out);
  transition-delay: calc(0.25s + var(--i) * 0.12s);
}
.ws.is-on .ws-rows li { opacity: 1; transform: none; }
.ws-name { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ws-qty { color: #4b5563; font-variant-numeric: tabular-nums; }
.ws-bar2 { width: 28%; height: 6px; border-radius: 3px; background: #eee; overflow: hidden; }
.ws-bar2 b { display: block; height: 100%; width: 0; background: #111; transition: width 1s var(--ease-out); transition-delay: inherit; }
.ws-bar2 b.low { background: #dc2626; }
.ws.is-on .ws-bar2 b { width: var(--w); }
.ws-tag { font-size: 0.82em; padding: 2px 8px; border-radius: 999px; border: 1px solid #d4d4d4; white-space: nowrap; }
.ws-tag--ok { background: #111; color: #fff; border-color: #111; }
.ws-tag--alert { background: var(--c-accent); color: #fff; border-color: var(--c-accent); }

/* Punto de venta */
.ws-pos { display: grid; grid-template-columns: 1.1fr 1fr; gap: 1.4em; }
.ws-keys { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.6em; align-content: start; }
.ws-keys span {
  display: grid; place-items: center; aspect-ratio: 1.2; border-radius: 8px; background: #f3f3f3; font-weight: 600;
  opacity: 0; transform: scale(0.9); transition: opacity 0.4s, transform 0.5s var(--ease-out); transition-delay: calc(0.2s + var(--i) * 0.07s);
}
.ws.is-on .ws-keys span { opacity: 1; transform: none; }
.ws-ticket { display: flex; flex-direction: column; border-left: 1px dashed rgba(0, 0, 0, 0.2); padding-left: 1.2em; }
.ws-total { margin-top: auto; padding-top: 0.8em; display: flex; justify-content: space-between; font-size: 1.2em; }
.ws-pay { margin-top: 0.7em; text-align: center; padding: 0.6em; border-radius: 8px; background: #111; color: #fff; font-weight: 600; }

/* NFC */
.ws-nfc { display: grid; grid-template-columns: 1.3fr 1fr; gap: 1.4em; align-items: center; }
.ws-radio { width: 14px; height: 14px; border-radius: 50%; border: 1.5px solid #9ca3af; flex: none; }
.ws-rows li.sel .ws-radio { border: 4px solid var(--c-accent); }
.ws-rows li.sel { font-weight: 600; }
.ws-note { margin-top: 0.9em; color: #6b7280; }
@media (max-width: 639px) { .ws-nfc .ws-note { display: none; } .ws-rows li { padding-block: 0.55em; } }
.ws-phone { position: relative; justify-self: center; width: 52%; aspect-ratio: 9 / 18; border-radius: 18px; border: 3px solid #111; display: grid; place-items: center; }
.ws-phone-in { font-weight: 700; padding: 0.5em 0.8em; border-radius: 999px; background: #1FA855; color: #fff; font-size: 0.9em; }
.ws-wave { position: absolute; inset: -20%; border-radius: 50%; border: 1.5px solid var(--c-accent); opacity: 0; }
.ws.is-on .ws-wave { animation: ws-wave 2.4s ease-out infinite; }
.ws.is-on .ws-wave + .ws-wave { animation-delay: 1.2s; }
@keyframes ws-wave { from { transform: scale(0.5); opacity: 0.8; } to { transform: scale(1.2); opacity: 0; } }

/* Lealtad */
.ws-stamps { margin-top: 1.4em; display: grid; grid-template-columns: repeat(5, 1fr); gap: 0.8em; max-width: 26em; }
.ws-stamps span { aspect-ratio: 1; border-radius: 50%; border: 1.5px dashed #c4c4c4; }
.ws-stamps span.full { border: 0; background: #111; transform: scale(0); transition: transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1); transition-delay: calc(0.2s + var(--i) * 0.1s); }
.ws.is-on .ws-stamps span.full { transform: scale(1); }
.ws-points { margin-top: 1.2em; display: flex; justify-content: space-between; max-width: 26em; padding-top: 0.8em; border-top: 1px solid rgba(0, 0, 0, 0.1); font-size: 1.15em; }
.ws-points b { color: var(--c-accent); }

@media (prefers-reduced-motion: reduce) {
  .ws-rows li, .ws-keys span { opacity: 1; transform: none; transition: none; }
  .ws-stamps span.full { transform: none; transition: none; }
  .ws.is-on .ws-shot, .ws.is-on .ws-wave { animation: none; }
}
</style>
