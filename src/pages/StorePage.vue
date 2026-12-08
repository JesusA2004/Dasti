<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight, ArrowUpRight, MapPin, Package, RefreshCw, ShoppingBag, Store, Tag, Truck } from '@lucide/vue'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import ProductRow from '@/components/store/ProductRow.vue'
import CartDrawer from '@/components/store/CartDrawer.vue'
import StoreEnterprise from '@/components/store/storefront/StoreEnterprise.vue'
import StorePackage from '@/components/store/storefront/StorePackage.vue'
import StoryMarquee from '@/components/home/story/StoryMarquee.vue'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import { PAYMENT_PAGE_ROUTE } from '@/data/payments'
import { buildWhatsAppUrl } from '@/config/contact'
import { money, price, type PublicPromotion, type StoreProduct } from '@/services/storeApi'
import { useCartStore } from '@/stores/cart'
import { useAccountStore } from '@/stores/account'

const cart = useCartStore()
const account = useAccountStore()
const route = useRoute()
const router = useRouter()

const cfg = computed(() => cart.config)
const ship = computed(() => cfg.value?.shipping)

const categories = computed(() => {
  const map = new Map<string, StoreProduct[]>()
  for (const p of cfg.value?.products ?? []) {
    const key = p.category || 'Otros'
    if (!map.has(key)) map.set(key, [])
    map.get(key)!.push(p)
  }
  return [...map.entries()].map(([name, products]) => ({ name, products, id: `cat-${slug(name)}` }))
})

/** La categoría de tarjetas NFC termina con el Plan Empresarial (sólo cotización). */
const isNfc = (name: string) => name.toLowerCase().includes('nfc')

/* Texto gigante entre el catálogo y la entrega */
const marqueeRows = [
  ['Precio final', 'IVA incluido', 'Pago con tarjeta', 'Sin cargos extra'],
  ['Recoge sin costo', 'Entrega en Morelos', 'Envíos a todo México'],
]

function slug(s: string) {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

const sortedTiers = computed(() => [...(ship.value?.tiers ?? [])].sort((a, b) => a.upToKm - b.upToKm))
const deliveryRange = computed(() => {
  const costs = sortedTiers.value.map((t) => t.cost)
  if (!costs.length) return ''
  const min = Math.min(...costs)
  const max = Math.max(...costs)
  const fmt = (n: number) => (n === 0 ? 'sin costo' : price(n))
  return min === max ? fmt(min) : `de ${fmt(min)} a ${price(max)}`
})

/* ── Promociones automáticas ── */
const promotions = computed(() => cfg.value?.promotions ?? [])
const fmtEnds = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })
function promoDetail(p: PublicPromotion) {
  const parts = ['Se aplica sola al pagar']
  if (p.minSubtotal > 0) parts.push(`en compras desde ${price(p.minSubtotal)}`)
  if (p.endsAt) parts.push(`hasta el ${fmtEnds(p.endsAt)}`)
  return `${parts.join(', ')}.`
}

const waGeneral = buildWhatsAppUrl('Hola, tengo una pregunta sobre los paquetes de la tienda en línea de DASTI.')

onMounted(async () => {
  void account.init()
  await cart.loadConfig(true)
})

// /tienda?carrito=1 abre el carrito (lo usa CartButton desde otras páginas)
watch(
  () => route.query.carrito,
  (v) => {
    if (v === '1') {
      cart.openDrawer()
      void router.replace({ query: { ...route.query, carrito: undefined } })
    }
  },
  { immediate: true },
)
</script>

<template>
  <div class="shop pt-[96px]">
    <!-- ─── Encabezado: foto real + cómo se forma el total ─── -->
    <div class="shell pb-16 pt-6 sm:pb-20 sm:pt-10">
      <section class="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12" aria-labelledby="store-title">
        <div class="lg:col-span-7">
          <h1 id="store-title" class="display-1 text-fg">
            <span class="h1-kw">Tienda en línea de tarjetas NFC</span>
            <span class="line-mask"><span style="--d: 120ms">Paquetes con</span></span>
            <span class="line-mask"><span style="--d: 220ms">precio final.</span></span>
          </h1>
          <p class="lead animate-rise mt-8 max-w-[56ch]" style="--d: 360ms">
            Los precios están en pesos mexicanos con IVA incluido. Compra en línea con tarjeta y elige si recoges tu
            pedido con nosotros o te lo llevamos.
          </p>

          <!-- La cuenta, renglón por renglón -->
          <aside class="sum mt-12 max-w-xl" aria-labelledby="total-how">
            <h2 id="total-how" class="animate-rise text-sm font-semibold text-fg" style="--d: 420ms">Cómo se forma tu total</h2>
            <dl class="mt-4">
              <div class="sum-row animate-rise" style="--d: 480ms">
                <span class="sum-op" aria-hidden="true"></span>
                <dt>Precio del paquete</dt>
                <dd>IVA incluido</dd>
              </div>
              <div class="sum-row animate-rise" style="--d: 560ms">
                <span class="sum-op" aria-hidden="true">+</span>
                <dt>Envío</dt>
                <dd>Según distancia, o gratis si recoges</dd>
              </div>
              <div class="sum-row sum-row--total animate-rise" style="--d: 680ms">
                <span class="sum-op" aria-hidden="true">=</span>
                <dt>Total que pagas</dt>
                <dd>Lo ves completo antes de pagar</dd>
              </div>
            </dl>
            <p class="animate-rise mt-5 text-xs leading-relaxed text-fg-3" style="--d: 760ms">
              Compra en línea con tarjeta de crédito o débito. También aceptamos terminal y efectivo en Morelos, y
              transferencia a todo México.
            </p>
          </aside>
        </div>

        <div class="hero-photo lg:col-span-5">
          <SitePhoto
            photo="nfcSoportes"
            ratio="4/5"
            :eager="true"
            sizes="(min-width: 1024px) 36vw, 100vw"
            caption="Foto real: tarjetas NFC de DASTI, cada una con su soporte de madera."
          />
        </div>
      </section>
    </div>

    <!-- ─── Aviso de la tienda ─── -->
    <div v-if="cfg?.store.notice" class="shell pb-8">
      <p class="notice text-sm text-fg-2" role="note">{{ cfg.store.notice }}</p>
    </div>

    <!-- ─── Promociones vigentes ─── -->
    <div v-if="promotions.length" class="shell pb-10">
      <ul class="grid border-t border-line" :class="promotions.length > 1 ? 'md:grid-cols-2 md:gap-x-10' : ''" aria-label="Promociones vigentes">
        <li v-for="(p, i) in promotions" :key="i" v-reveal="{ variant: 'up', delay: i * 80 }" class="promo">
          <Tag :size="20" class="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
          <div class="min-w-0">
            <p class="font-semibold text-fg">{{ p.label }}</p>
            <p class="mt-0.5 text-sm text-fg-2">{{ promoDetail(p) }}</p>
            <p v-if="p.accountOnly && !account.loggedIn" class="mt-2 text-sm text-fg-2">
              Es para clientes con cuenta.
              <RouterLink :to="{ path: '/cuenta', query: { modo: 'registro', volver: '/tienda' } }" class="link-u font-medium text-fg">Crea tu cuenta gratis</RouterLink>
              o <RouterLink :to="{ path: '/cuenta', query: { volver: '/tienda' } }" class="link-u text-fg">inicia sesión</RouterLink>.
            </p>
          </div>
        </li>
      </ul>
    </div>

    <!-- ─── Estados de carga / error ─── -->
    <section v-if="!cfg && cart.loadingConfig" class="shell pb-20" aria-busy="true" aria-label="Cargando paquetes">
      <div class="grid gap-8 md:grid-cols-2 xl:grid-cols-4">
        <div v-for="n in 4" :key="n">
          <div class="h-[14.4rem] animate-pulse rounded-[8px] bg-paper-2" />
          <div class="mt-5 h-5 w-40 animate-pulse rounded bg-paper-2" />
          <div class="mt-3 h-4 w-56 max-w-full animate-pulse rounded bg-paper-2" />
          <div class="mt-6 h-9 w-32 animate-pulse rounded bg-paper-2" />
        </div>
      </div>
    </section>

    <section v-else-if="!cfg && cart.configError" class="shell pb-20" role="alert">
      <div class="state flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p class="title-4 text-fg">No pudimos cargar los paquetes.</p>
          <p class="mt-1 text-sm text-fg-2">{{ cart.configError }}</p>
        </div>
        <div class="flex flex-wrap gap-3">
          <button type="button" class="btn btn-line btn-plain" @click="cart.loadConfig(true)">
            <RefreshCw :size="16" aria-hidden="true" /> Reintentar
          </button>
          <a :href="waGeneral" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-plain">
            <WhatsAppIcon :size="16" /> Escríbenos
          </a>
        </div>
      </div>
    </section>

    <template v-else-if="cfg">
      <section v-if="!cfg.store.enabled" class="shell pb-20">
        <div class="state flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p class="title-4 text-fg">La tienda en línea está en pausa.</p>
            <p class="mt-1 text-sm text-fg-2">Puedes ver los precios y pedir tu paquete por WhatsApp.</p>
          </div>
          <a :href="waGeneral" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-plain">
            <WhatsAppIcon :size="16" /> Pedir por WhatsApp
          </a>
        </div>
      </section>

      <!-- Índice de categorías (sólo si hay más de una) -->
      <nav v-if="categories.length > 1" class="shell pb-6" aria-label="Categorías">
        <ul class="flex flex-wrap gap-2">
          <li v-for="c in categories" :key="c.id">
            <a :href="`#${c.id}`" class="chip min-h-[44px] hover:border-fg-3 hover:text-fg">{{ c.name }} <span class="mono text-fg-3">{{ c.products.length }}</span></a>
          </li>
        </ul>
      </nav>

      <!-- ─── Catálogo ─── -->
      <section
        v-for="c in categories"
        :id="c.id"
        :key="c.id"
        class="shell pb-16"
        :aria-labelledby="`${c.id}-title`"
      >
        <div class="cat-head flex flex-wrap items-end justify-between gap-4 pb-5">
          <h2 :id="`${c.id}-title`" v-reveal="'clip'" class="display-2 text-fg">{{ c.name }}</h2>
          <RouterLink
            v-if="c.name.toLowerCase().includes('nfc')"
            to="/productos/tarjetas-nfc"
            class="u-line inline-flex min-h-[44px] items-center text-sm font-medium text-fg-2 hover:text-fg"
          >Cómo funcionan las tarjetas NFC</RouterLink>
        </div>
        <!-- Tarjetas NFC: paquetes comparables + Plan Empresarial -->
        <template v-if="isNfc(c.name)">
          <p class="mt-6 text-[0.95rem] text-fg-2">
            Tarjeta individual y <strong class="font-semibold text-fg">combos más vendidos</strong>. Precios finales, IVA incluido.
          </p>
          <div class="mt-8 grid gap-x-6 gap-y-12 md:grid-cols-2 xl:grid-cols-4">
            <div v-for="(p, i) in c.products" :key="p.id" v-reveal="{ variant: 'up', delay: (i % 4) * 90 }" class="flex">
              <StorePackage class="w-full" :product="p" :can-buy-online="cfg.store.enabled" />
            </div>
          </div>
          <div v-reveal="'up'" class="mt-14">
            <StoreEnterprise />
          </div>
        </template>
        <div v-else class="divide-y divide-line">
          <ProductRow v-for="p in c.products" :key="p.id" :product="p" :can-buy-online="cfg.store.enabled" />
        </div>
      </section>

      <p v-if="!categories.length" class="shell pb-20 text-fg-2">Por ahora no hay paquetes publicados. Escríbenos por WhatsApp.</p>

      <!-- ─── Texto gigante ─── -->
      <StoryMarquee :rows="marqueeRows" label="Así compras en la tienda" />

      <!-- ─── Entrega ─── -->
      <section class="section-sm border-t border-line" aria-labelledby="delivery-title">
        <div class="shell">
          <div class="grid gap-6 lg:grid-cols-12 lg:items-end">
            <h2 id="delivery-title" v-reveal="'clip'" class="display-2 text-fg lg:col-span-6">Recoge o recibe tu pedido</h2>
            <p v-reveal="{ variant: 'up', delay: 100 }" class="text-fg-2 lg:col-span-6">
              El costo de envío depende de la distancia desde {{ cfg.shipping.originLabel || 'nuestro punto de entrega' }}.
              Lo calculamos al elegir tu zona o compartir tu ubicación, antes de pagar.
            </p>
          </div>

          <div class="ways mt-12 grid md:grid-cols-3">
            <div v-if="cfg.shipping.pickup.enabled" v-reveal="{ variant: 'up', delay: 0 }" class="way">
              <Store :size="22" class="text-fg" aria-hidden="true" />
              <h3 class="title-4 mt-6 text-fg">{{ cfg.shipping.pickup.label }}</h3>
              <p class="mt-1 text-sm font-medium text-fg">Sin costo</p>
              <p class="mt-3 text-sm leading-relaxed text-fg-2">{{ cfg.shipping.pickup.instructions }}</p>
            </div>

            <div v-if="cfg.shipping.delivery.enabled" v-reveal="{ variant: 'up', delay: 90 }" class="way">
              <MapPin :size="22" class="text-fg" aria-hidden="true" />
              <h3 class="title-4 mt-6 text-fg">{{ cfg.shipping.delivery.label }}</h3>
              <p class="mt-1 text-sm font-medium capitalize-first text-fg">{{ deliveryRange }}</p>
              <table class="mt-4 w-full text-sm">
                <caption class="sr-only">Costo de entrega a domicilio por distancia</caption>
                <thead>
                  <tr class="text-left text-xs text-fg-3">
                    <th scope="col" class="pb-2 font-medium">Distancia</th>
                    <th scope="col" class="pb-2 text-right font-medium">Envío</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(t, i) in sortedTiers" :key="i" class="border-t border-line">
                    <td class="py-2 text-fg-2">
                      <span class="tabular">{{ i === 0 ? `Hasta ${t.upToKm} km` : `${sortedTiers[i - 1]!.upToKm}–${t.upToKm} km` }}</span>
                      <span v-if="t.label" class="block text-xs text-fg-3">{{ t.label }}</span>
                    </td>
                    <td class="tabular py-2 text-right font-medium text-fg">{{ t.cost === 0 ? 'Gratis' : price(t.cost) }}</td>
                  </tr>
                </tbody>
              </table>
              <p v-if="cfg.shipping.freeOver > 0" class="mt-3 text-xs text-fg-3">
                Envío a domicilio gratis en compras desde {{ price(cfg.shipping.freeOver) }}.
              </p>
            </div>

            <div v-if="cfg.shipping.national.enabled" v-reveal="{ variant: 'up', delay: 180 }" class="way">
              <Truck :size="22" class="text-fg" aria-hidden="true" />
              <h3 class="title-4 mt-6 text-fg">{{ cfg.shipping.national.label }}</h3>
              <p class="mt-1 text-sm font-medium text-fg">{{ price(cfg.shipping.national.cost) }} a toda la República</p>
              <p v-if="cfg.shipping.national.eta" class="mt-3 text-sm leading-relaxed text-fg-2">Llega en {{ cfg.shipping.national.eta }}.</p>
            </div>
          </div>

          <!-- Pago con tarjeta -->
          <div class="mt-16 grid gap-8 border-t border-line pt-10 md:grid-cols-12 md:items-center md:gap-10">
            <div class="md:col-span-5">
              <SitePhoto photo="pagoTarjeta" ratio="16/10" sizes="(min-width: 768px) 36vw, 100vw" />
            </div>
            <div class="md:col-span-7">
              <h3 v-reveal="'clip'" class="display-3 text-fg">Compra en línea con tarjeta de crédito o débito</h3>
              <p class="mt-4 max-w-[52ch] text-[0.98rem] leading-relaxed text-fg-2">
                Antes de pagar ves el total completo: paquete y envío, sin cargos extra.
              </p>
              <p class="mt-6 text-sm font-medium text-fg">También puedes pagar así, lo acordamos por WhatsApp:</p>
              <ul class="pay-list mt-3" aria-label="Otras formas de pago">
                <li>Terminal (tarjeta) en Morelos</li>
                <li>Transferencia a todo México</li>
                <li>Efectivo en Morelos</li>
              </ul>
              <div class="mt-7 flex flex-wrap gap-2.5">
                <a :href="waGeneral" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-plain btn-sm min-h-[44px]">
                  <WhatsAppIcon :size="15" /> Acordar por WhatsApp
                </a>
                <RouterLink :to="PAYMENT_PAGE_ROUTE" class="btn btn-line btn-sm min-h-[44px]">
                  Ver métodos de pago
                  <span class="btn-orb"><ArrowUpRight :size="14" /></span>
                </RouterLink>
              </div>
            </div>
          </div>

          <div class="mt-14 flex flex-col gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
            <p class="flex items-center gap-3 text-sm text-fg-2">
              <Package :size="18" class="shrink-0 text-fg-3" aria-hidden="true" />
              ¿Necesitas más piezas o un paquete distinto? Lo cotizamos contigo.
            </p>
            <a :href="waGeneral" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-plain btn-sm min-h-[44px] self-start sm:self-auto">
              <WhatsAppIcon :size="16" /> Escríbenos por WhatsApp
            </a>
          </div>
        </div>
      </section>
    </template>

    <!-- ─── Barra de carrito ─── -->
    <Transition name="cart-bar">
      <div
        v-if="cart.count > 0 && !cart.drawerOpen"
        class="fixed bottom-4 left-4 z-40 max-w-[calc(100vw-6.5rem)] sm:bottom-6 sm:left-6"
      >
        <button
          type="button"
          class="cart-bar flex min-h-[52px] items-center gap-3 rounded-[14px] py-2 pl-4 pr-2 shadow-[var(--shadow-deep)]"
          aria-haspopup="dialog"
          @click="cart.openDrawer()"
        >
          <ShoppingBag :size="18" aria-hidden="true" />
          <span class="text-sm">
            <span class="font-semibold">{{ cart.count }} {{ cart.count === 1 ? 'artículo' : 'artículos' }}</span>
            <span class="tabular ml-2 opacity-70 max-[380px]:hidden">{{ money(cart.catalogSubtotal) }}</span>
          </span>
          <span class="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-accent px-3 text-sm font-medium text-white">
            Ver carrito <ArrowRight :size="15" aria-hidden="true" />
          </span>
        </button>
      </div>
    </Transition>

    <CartDrawer />
  </div>
</template>

<style scoped>
/* Núcleo DASTI: blanco, negro verdadero y grises; el azul sólo como acento */
.shop { background: #fff; }
:global(:root:not([data-theme='dark']) .shop) {
  --c-fg: #000;
  --c-fg-2: #4A4A4A;
  --c-fg-3: #6B6B6B;
  --c-line: rgba(0, 0, 0, 0.1);
  --c-line-2: rgba(0, 0, 0, 0.2);
  --c-paper-2: #F4F4F4;
}
:global([data-theme='dark'] .shop) { background: var(--c-paper); }

.h1-kw {
  display: block;
  margin-bottom: 1.1rem;
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0;
  color: var(--c-fg-2);
}

/* La cuenta: renglones con reglas finas; el del total con regla negra que se dibuja */
.sum-row {
  position: relative;
  display: grid;
  grid-template-columns: 1.6rem minmax(0, 1fr) auto;
  align-items: baseline;
  gap: 0.25rem 0.75rem;
  padding-block: 0.85rem;
  border-top: 1px solid var(--c-line);
  font-size: 0.95rem;
}
.sum-row dt { color: var(--c-fg-2); }
.sum-row dd { text-align: right; font-weight: 500; color: var(--c-fg); }
.sum-op { font-family: var(--font-mono); font-size: 1.1rem; color: var(--c-fg-3); }
.sum-row--total { border-top-color: transparent; }
.sum-row--total::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: -1px;
  height: 1.5px;
  background: var(--c-fg);
  transform-origin: left;
  animation: sum-rule 1s var(--ease-out) 0.85s both;
}
.sum-row--total dt { font-weight: 600; color: var(--c-fg); font-size: 1.05rem; }
.sum-row--total dd { font-weight: 400; color: var(--c-fg-2); }
.sum-row--total .sum-op { color: var(--c-accent); }
@keyframes sum-rule { from { transform: scaleX(0); } }
@media (max-width: 479px) {
  .sum-row { grid-template-columns: 1.4rem minmax(0, 1fr); }
  .sum-row dd { grid-column: 2; text-align: left; }
}

/* Foto: entra como ventana que se abre */
.hero-photo :deep(.site-photo__frame) { border-radius: 6px; animation: hero-open 1.2s var(--ease-out) 0.2s both; }
@keyframes hero-open { from { clip-path: inset(12% 12% 12% 12%); } to { clip-path: inset(0 0 0 0); } }
@media (max-width: 1023.98px) {
  .hero-photo :deep(.site-photo__frame) { aspect-ratio: 4 / 3 !important; }
  .hero-photo :deep(img) { object-position: 50% 88% !important; }
}

.notice { border-left: 2px solid var(--c-fg); padding: 0.4rem 0 0.4rem 1rem; }
.promo { display: flex; gap: 14px; padding: 18px 0; border-bottom: 1px solid var(--c-line); }
.state { border-top: 1px solid var(--c-line-2); border-bottom: 1px solid var(--c-line-2); padding-block: 1.75rem; }

.cat-head { border-bottom: 1px solid var(--c-line-2); }

/* Entrega: columnas separadas por reglas finas, sin cajas */
.way { padding: 1.75rem 0; border-top: 1px solid var(--c-line); }
@media (min-width: 768px) {
  .ways { border-top: 1px solid var(--c-line); }
  .way { border-top: 0; padding: 0.5rem 1.75rem 0.5rem; }
  .way + .way { border-left: 1px solid var(--c-line); }
  .way:first-child { padding-left: 0; }
}

.pay-list { display: flex; flex-wrap: wrap; border-top: 1px solid var(--c-line); }
.pay-list li { padding: 0.6rem 1.25rem 0.6rem 0; font-size: 0.9rem; color: var(--c-fg); border-bottom: 1px solid var(--c-line); }

.capitalize-first::first-letter { text-transform: uppercase; }

.cart-bar { background: #000; color: #fff; }
:global([data-theme='dark'] .cart-bar) { background: #fff; color: #000; }
.cart-bar:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 3px; }
.cart-bar-enter-active { transition: transform 0.4s var(--ease-out), opacity 0.3s ease; }
.cart-bar-leave-active { transition: transform 0.2s ease, opacity 0.2s ease; }
.cart-bar-enter-from,
.cart-bar-leave-to { transform: translate3d(0, 16px, 0); opacity: 0; }

@media (prefers-reduced-motion: reduce) {
  .sum-row--total::before, .hero-photo :deep(.site-photo__frame) { animation: none; }
}
</style>
