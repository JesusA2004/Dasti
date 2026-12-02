<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight, ArrowUpRight, MapPin, Package, RefreshCw, ShoppingBag, Store, Tag, Truck } from '@lucide/vue'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import ProductRow from '@/components/store/ProductRow.vue'
import CartDrawer from '@/components/store/CartDrawer.vue'
import EnterpriseCard from '@/components/store/EnterpriseCard.vue'
import PackageCard from '@/components/store/PackageCard.vue'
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
const PKG_TONES = ['sky', 'leaf', 'sun', 'coral'] as const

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
  <div class="pt-[96px]">
    <!-- ─── Encabezado: foto real + cómo se forma el total ─── -->
    <div class="shell pb-14 pt-6 sm:pt-10">
      <section class="store-hero grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12" aria-labelledby="store-title">
        <div class="lg:col-span-7">
          <h1 id="store-title" class="display-1 text-fg">
            <span class="h1-kw">Tienda en línea de tarjetas NFC</span>
            <span class="line-mask"><span style="--d: 120ms">Paquetes con</span></span>
            <span class="line-mask"><span style="--d: 220ms" class="serif">precio final.</span></span>
          </h1>
          <p class="lead animate-rise mt-8 max-w-[56ch]" style="--d: 360ms">
            Los precios están en pesos mexicanos con IVA incluido. Compra en línea con tarjeta y elige si recoges tu
            pedido con nosotros o te lo llevamos.
          </p>

          <aside class="animate-rise mt-9 max-w-xl" style="--d: 440ms" aria-labelledby="total-how">
            <div class="total-panel p-6 sm:p-7">
              <h2 id="total-how" class="text-sm font-semibold text-fg">Cómo se forma tu total</h2>
              <dl class="mt-5 text-sm">
                <div class="grid grid-cols-[22px_minmax(0,1fr)_auto] items-baseline gap-x-2 pb-3">
                  <span class="mono text-fg-3" aria-hidden="true"></span>
                  <dt class="text-fg-2">Precio del paquete</dt>
                  <dd class="text-right font-medium text-fg">IVA incluido</dd>
                </div>
                <div class="grid grid-cols-[22px_minmax(0,1fr)_auto] items-baseline gap-x-2 border-t border-line py-3">
                  <span class="mono text-fg-3" aria-hidden="true">+</span>
                  <dt class="text-fg-2">Envío</dt>
                  <dd class="text-right font-medium text-fg">Según distancia, o gratis si recoges</dd>
                </div>
                <div class="grid grid-cols-[22px_minmax(0,1fr)_auto] items-baseline gap-x-2 border-t border-fg/70 pt-3">
                  <span class="mono text-fg" aria-hidden="true">=</span>
                  <dt class="font-semibold text-fg">Total que pagas</dt>
                  <dd class="text-right text-fg-2">Lo ves completo antes de pagar</dd>
                </div>
              </dl>
              <p class="mt-5 text-xs leading-relaxed text-fg-3">
                Compra en línea con tarjeta de crédito o débito. También aceptamos terminal y efectivo en Morelos, y
                transferencia a todo México.
              </p>
            </div>
          </aside>
        </div>

        <div class="hero-photo animate-rise lg:col-span-5" style="--d: 260ms">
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
      <p class="rounded-[12px] border border-line-2 bg-paper-2 px-5 py-4 text-sm text-fg-2" role="note">{{ cfg.store.notice }}</p>
    </div>

    <!-- ─── Promociones vigentes ─── -->
    <div v-if="promotions.length" class="shell pb-8">
      <ul class="grid gap-3" :class="promotions.length > 1 ? 'md:grid-cols-2' : ''" aria-label="Promociones vigentes">
        <li v-for="(p, i) in promotions" :key="i" class="promo">
          <Tag :size="20" class="mt-0.5 shrink-0 text-coral" aria-hidden="true" />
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
      <div class="panel divide-y divide-line px-5 sm:px-8">
        <div v-for="n in 3" :key="n" class="grid gap-6 py-10 sm:grid-cols-[9.25rem_1fr] lg:grid-cols-[10.5rem_1fr_27rem]">
          <div class="aspect-[5/8] w-[96px] animate-pulse rounded-[10px] bg-paper-2 sm:w-full" />
          <div class="space-y-3">
            <div class="h-5 w-48 animate-pulse rounded bg-paper-2" />
            <div class="h-4 w-72 max-w-full animate-pulse rounded bg-paper-2" />
          </div>
          <div class="h-40 animate-pulse rounded-[12px] bg-paper-2" />
        </div>
      </div>
    </section>

    <section v-else-if="!cfg && cart.configError" class="shell pb-20" role="alert">
      <div class="panel flex flex-col items-start gap-5 p-7 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <p class="font-semibold text-fg">No pudimos cargar los paquetes.</p>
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
        <div class="panel flex flex-col items-start gap-5 p-7 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <p class="font-semibold text-fg">La tienda en línea está en pausa.</p>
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
            <a :href="`#${c.id}`" class="chip hover:border-fg-3 hover:text-fg">{{ c.name }} <span class="mono text-fg-3">{{ c.products.length }}</span></a>
          </li>
        </ul>
      </nav>

      <!-- ─── Catálogo ─── -->
      <section
        v-for="c in categories"
        :id="c.id"
        :key="c.id"
        class="shell pb-14"
        :aria-labelledby="`${c.id}-title`"
      >
        <div class="cat-head flex flex-wrap items-end justify-between gap-4 pb-5" :class="isNfc(c.name) ? 'is-wood' : ''">
          <h2 :id="`${c.id}-title`" class="display-3 flex items-center gap-3 text-fg"><span class="cat-bar" aria-hidden="true" />{{ c.name }}</h2>
          <RouterLink
            v-if="c.name.toLowerCase().includes('nfc')"
            to="/productos/tarjetas-nfc"
            class="u-line text-sm font-medium text-fg-2 hover:text-fg"
          >Cómo funcionan las tarjetas NFC</RouterLink>
        </div>
        <!-- Tarjetas NFC: paquetes comparables + Plan Empresarial -->
        <template v-if="isNfc(c.name)">
          <p class="mt-6 text-[0.95rem] text-fg-2">
            Tarjeta individual y <strong class="font-semibold text-fg">combos más vendidos</strong>. Precios finales, IVA incluido.
          </p>
          <div class="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            <PackageCard
              v-for="(p, i) in c.products"
              :key="p.id"
              :product="p"
              :can-buy-online="cfg.store.enabled"
              :tone="PKG_TONES[i % PKG_TONES.length]"
            />
          </div>
          <div class="mt-5">
            <EnterpriseCard />
          </div>
        </template>
        <div v-else class="divide-y divide-line">
          <ProductRow v-for="p in c.products" :key="p.id" :product="p" :can-buy-online="cfg.store.enabled" />
        </div>
      </section>

      <p v-if="!categories.length" class="shell pb-20 text-fg-2">Por ahora no hay paquetes publicados. Escríbenos por WhatsApp.</p>

      <!-- ─── Entrega ─── -->
      <section class="delivery-band section-sm" aria-labelledby="delivery-title">
        <div class="shell">
          <div class="grid gap-6 lg:grid-cols-12 lg:items-end">
            <h2 id="delivery-title" class="display-3 text-fg lg:col-span-6">Recoge o recibe tu pedido</h2>
            <p class="text-fg-2 lg:col-span-6">
              El costo de envío depende de la distancia desde {{ cfg.shipping.originLabel || 'nuestro punto de entrega' }}.
              Lo calculamos al elegir tu zona o compartir tu ubicación, antes de pagar.
            </p>
          </div>

          <div class="mt-10 grid gap-4 md:grid-cols-3">
            <div v-if="cfg.shipping.pickup.enabled" class="panel p-6">
              <Store :size="20" class="text-leaf" aria-hidden="true" />
              <h3 class="mt-5 font-semibold text-fg">{{ cfg.shipping.pickup.label }}</h3>
              <p class="mt-1 text-sm font-medium text-fg">Sin costo</p>
              <p class="mt-3 text-sm leading-relaxed text-fg-2">{{ cfg.shipping.pickup.instructions }}</p>
            </div>

            <div v-if="cfg.shipping.delivery.enabled" class="panel p-6">
              <MapPin :size="20" class="text-coral" aria-hidden="true" />
              <h3 class="mt-5 font-semibold text-fg">{{ cfg.shipping.delivery.label }}</h3>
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

            <div v-if="cfg.shipping.national.enabled" class="panel p-6">
              <Truck :size="20" class="text-accent" aria-hidden="true" />
              <h3 class="mt-5 font-semibold text-fg">{{ cfg.shipping.national.label }}</h3>
              <p class="mt-1 text-sm font-medium text-fg">{{ price(cfg.shipping.national.cost) }} a toda la República</p>
              <p v-if="cfg.shipping.national.eta" class="mt-3 text-sm leading-relaxed text-fg-2">Llega en {{ cfg.shipping.national.eta }}.</p>
            </div>
          </div>

          <!-- Pago con tarjeta -->
          <div class="pay-note mt-6 grid overflow-hidden md:grid-cols-12 md:items-center">
            <div class="p-3 md:col-span-5 md:p-4">
              <SitePhoto photo="pagoTarjeta" ratio="16/10" sizes="(min-width: 768px) 36vw, 100vw" />
            </div>
            <div class="px-6 pb-7 pt-3 md:col-span-7 md:px-8 md:py-6">
              <h3 class="title-4 text-fg">Compra en línea con tarjeta de crédito o débito</h3>
              <p class="mt-3 max-w-[52ch] text-[0.95rem] leading-relaxed text-fg-2">
                Antes de pagar ves el total completo: paquete y envío, sin cargos extra.
              </p>
              <p class="mt-5 text-sm font-medium text-fg">También puedes pagar así, lo acordamos por WhatsApp:</p>
              <ul class="mt-2.5 flex flex-wrap gap-2" aria-label="Otras formas de pago">
                <li class="pay-chip tone-sky">Terminal (tarjeta) en Morelos</li>
                <li class="pay-chip tone-leaf">Transferencia a todo México</li>
                <li class="pay-chip tone-sun">Efectivo en Morelos</li>
              </ul>
              <div class="mt-6 flex flex-wrap gap-2.5">
                <a :href="waGeneral" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-plain btn-sm">
                  <WhatsAppIcon :size="15" /> Acordar por WhatsApp
                </a>
                <RouterLink :to="PAYMENT_PAGE_ROUTE" class="btn btn-line btn-sm">
                  Ver métodos de pago
                  <span class="btn-orb"><ArrowUpRight :size="14" /></span>
                </RouterLink>
              </div>
            </div>
          </div>

          <div class="mt-10 flex flex-col gap-4 border-t border-line-2 pt-8 sm:flex-row sm:items-center sm:justify-between">
            <p class="flex items-center gap-3 text-sm text-fg-2">
              <Package :size="18" class="shrink-0 text-fg-3" aria-hidden="true" />
              ¿Necesitas más piezas o un paquete distinto? Lo cotizamos contigo.
            </p>
            <a :href="waGeneral" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-plain btn-sm self-start sm:self-auto">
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
          class="flex min-h-[52px] items-center gap-3 rounded-[14px] bg-ink py-2 pl-4 pr-2 text-on-ink shadow-[var(--shadow-deep)] dark:bg-on-ink dark:text-ink"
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
/* Banda cálida del encabezado (madera, como los soportes) */
.h1-kw {
  display: block;
  margin-bottom: 1.1rem;
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0;
  color: var(--c-fg-2);
}
/* Tableta: encuadre horizontal para que se vean las tarjetas con sus soportes */
@media (max-width: 1023.98px) {
  .hero-photo :deep(.site-photo__frame) { aspect-ratio: 4 / 3 !important; }
  .hero-photo :deep(img) { object-position: 50% 88% !important; }
}
.store-hero {
  border-radius: var(--r-xl);
  background: var(--c-wood-soft);
  padding: clamp(22px, 4vw, 52px);
}
@media (max-width: 639px) {
  .store-hero { margin-inline: -16px; border-radius: 0; padding: 32px 16px; }
}
.total-panel {
  border-radius: var(--r-lg);
  background: var(--c-surface);
  box-shadow: var(--shadow-soft);
}
.cat-head { border-bottom: 2px solid var(--c-line-2); }
.cat-bar { width: 22px; height: 4px; border-radius: 2px; background: var(--c-accent); flex-shrink: 0; }
.cat-head.is-wood { border-bottom-color: color-mix(in srgb, var(--c-wood) 40%, var(--c-line)); }
.cat-head.is-wood .cat-bar { background: var(--c-wood); }
.delivery-band { background: var(--c-sun-soft); }
.promo {
  display: flex;
  gap: 14px;
  border-radius: var(--r-lg);
  background: var(--c-coral-soft);
  padding: 18px 20px;
}
.pay-note { border-radius: var(--r-xl); background: var(--c-surface); }
.pay-chip { border-radius: 8px; padding: 0.35rem 0.7rem; font-size: 0.84rem; color: var(--c-fg); background: var(--tone-soft); }
.tone-sky { --tone-soft: var(--c-sky-soft); }
.tone-leaf { --tone-soft: var(--c-leaf-soft); }
.tone-sun { --tone-soft: var(--c-sun-soft); }
.capitalize-first::first-letter { text-transform: uppercase; }
.cart-bar-enter-active { transition: transform 0.4s var(--ease-out), opacity 0.3s ease; }
.cart-bar-leave-active { transition: transform 0.2s ease, opacity 0.2s ease; }
.cart-bar-enter-from,
.cart-bar-leave-to { transform: translate3d(0, 16px, 0); opacity: 0; }
</style>
