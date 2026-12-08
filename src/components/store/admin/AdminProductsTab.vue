<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowDown, ArrowUp, ChevronDown, ImageOff, Plus, Trash2 } from '@lucide/vue'
import AdminSwitch from '@/components/store/admin/AdminSwitch.vue'
import AdminNumber from '@/components/store/admin/AdminNumber.vue'
import { price, type AdminStoreConfig, type StoreProduct } from '@/services/storeApi'

/* El panel edita la copia de trabajo (draft) que recibe; el padre guarda. */
const props = defineProps<{ config: AdminStoreConfig }>()

const KNOWN_IMAGES = [
  'facebook', 'google-maps', 'instagram', 'menu-digital', 'sitio-web', 'tiktok', 'whatsapp', 'wifi',
].flatMap((n) => [`/img/products/nfc/3d/${n}-modelo-01.webp`, `/img/products/nfc/3d/${n}-modelo-02.webp`])

const open = ref<StoreProduct | null>(null)
const products = computed(() => props.config.products)
const categories = computed(() => [...new Set(products.value.map((p) => p.category).filter(Boolean))])

const priceRange = (p: StoreProduct) => {
  const ps = p.variants.map((v) => Number(v.price) || 0)
  if (!ps.length) return 'Sin precio'
  const min = Math.min(...ps)
  const max = Math.max(...ps)
  return min === max ? price(min) : `${price(min)} – ${price(max)}`
}

const slugify = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 60)

function uniqueId(base: string) {
  let id = slugify(base) || 'producto'
  let i = 2
  while (products.value.some((p) => p.id === id)) id = `${slugify(base) || 'producto'}-${i++}`
  return id
}

function addProduct() {
  const id = uniqueId('nuevo-paquete')
  products.value.push({
    id,
    category: categories.value[0] ?? 'General',
    name: 'Nuevo paquete',
    summary: '',
    includes: [],
    image: null,
    active: false,
    sellOnline: false,
    maxQty: 10,
    variants: [{ id: 'unico', label: 'Precio', price: 100 }],
  })
  open.value = products.value.at(-1) ?? null
}

function move(i: number, d: -1 | 1) {
  const j = i + d
  if (j < 0 || j >= products.value.length) return
  const arr = products.value
  ;[arr[i], arr[j]] = [arr[j]!, arr[i]!]
}

function removeProduct(i: number) {
  const p = products.value[i]
  if (!p) return
  if (!window.confirm(`¿Eliminar «${p.name}»? Si sólo quieres ocultarlo, desactiva «Visible en la tienda».`)) return
  products.value.splice(i, 1)
}

function addVariant(p: StoreProduct) {
  let n = p.variants.length + 1
  while (p.variants.some((v) => v.id === `opcion-${n}`)) n++
  p.variants.push({ id: `opcion-${n}`, label: `Opción ${n}`, price: p.variants.at(-1)?.price ?? 100 })
}

const includesText = (p: StoreProduct) => p.includes.join('\n')
function setIncludes(p: StoreProduct, v: string) {
  p.includes = v.split('\n').map((s) => s.trim()).filter(Boolean)
}
const imageOk = ref<Record<string, boolean>>({})
</script>

<template>
  <div>
    <!-- Estado general de la tienda -->
    <section class="panel p-5 sm:p-6" aria-labelledby="adm-store">
      <h2 id="adm-store" class="font-semibold text-fg">Tienda</h2>
      <div class="mt-4 space-y-4">
        <AdminSwitch
          id="adm-store-enabled"
          v-model="config.store.enabled"
          label="Tienda en línea abierta"
          description="Si la cierras, los precios siguen visibles pero no se puede comprar en línea."
        />
        <div>
          <label for="adm-notice" class="field-label">Aviso en la tienda (opcional)</label>
          <input id="adm-notice" v-model="config.store.notice" class="field" maxlength="300" placeholder="Ej. Pedidos del 20 al 31 de diciembre se entregan en enero." />
        </div>
      </div>
    </section>

    <div class="mt-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 class="font-semibold text-fg">Paquetes <span class="tabular font-normal text-fg-3">({{ products.length }})</span></h2>
        <p class="mt-1 text-sm text-fg-3">El orden de esta lista es el orden en la tienda. Los precios son finales, con IVA incluido.</p>
      </div>
      <button type="button" class="btn btn-line btn-sm btn-plain" @click="addProduct">
        <Plus :size="16" aria-hidden="true" /> Agregar paquete
      </button>
    </div>

    <ul class="mt-4 grid items-start gap-3 xl:grid-cols-2">
      <li v-for="(p, i) in products" :key="i" class="panel overflow-hidden" :class="open === p ? 'xl:col-span-2' : ''">
        <!-- Encabezado del producto -->
        <div class="flex items-center gap-2 p-3 sm:gap-3 sm:p-4">
          <button
            type="button"
            class="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-[10px] text-left"
            :aria-expanded="open === p"
            :aria-controls="`adm-p-${i}`"
            @click="open = open === p ? null : p"
          >
            <span class="grid h-14 w-10 shrink-0 place-items-center overflow-hidden rounded-[6px] border border-line bg-paper-2">
              <img v-if="p.image" :src="p.image" alt="" class="h-full w-full object-cover" />
              <ImageOff v-else :size="14" class="text-fg-3" aria-hidden="true" />
            </span>
            <span class="min-w-0 flex-1">
              <span class="block truncate font-medium text-fg">{{ p.name || 'Sin nombre' }}</span>
              <span class="block truncate text-sm text-fg-3">{{ p.category }} · <span class="tabular">{{ priceRange(p) }}</span></span>
            </span>
            <span class="hidden shrink-0 gap-1.5 sm:flex">
              <span v-if="!p.active" class="chip !py-0.5">Oculto</span>
              <span v-else-if="p.sellOnline" class="chip !border-accent/40 !py-0.5 !text-accent">Se cobra en línea</span>
              <span v-else class="chip !py-0.5">Por WhatsApp</span>
            </span>
            <ChevronDown :size="18" class="shrink-0 text-fg-3 transition-transform" :class="open === p ? 'rotate-180' : ''" aria-hidden="true" />
          </button>
          <div class="flex shrink-0 items-center">
            <button type="button" class="grid h-11 w-11 place-items-center rounded-[8px] text-fg-3 hover:text-fg disabled:opacity-30" :disabled="i === 0" :aria-label="`Subir ${p.name}`" @click="move(i, -1)">
              <ArrowUp :size="16" aria-hidden="true" />
            </button>
            <button type="button" class="grid h-11 w-11 place-items-center rounded-[8px] text-fg-3 hover:text-fg disabled:opacity-30" :disabled="i === products.length - 1" :aria-label="`Bajar ${p.name}`" @click="move(i, 1)">
              <ArrowDown :size="16" aria-hidden="true" />
            </button>
          </div>
        </div>

        <!-- Interruptores rápidos (siempre visibles) -->
        <div class="grid gap-3 border-t border-line px-4 py-3 sm:grid-cols-2 sm:px-5">
          <AdminSwitch :id="`adm-p-${i}-active`" v-model="p.active" label="Visible en la tienda" />
          <AdminSwitch
            :id="`adm-p-${i}-online`"
            v-model="p.sellOnline"
            label="Cobrar en línea"
            description="Apagado: se muestra el precio con el botón «Cotizar por WhatsApp»."
          />
        </div>

        <!-- Editor -->
        <div v-show="open === p" :id="`adm-p-${i}`" class="border-t border-line bg-paper/40 px-4 py-5 sm:px-5">
          <div class="xl:grid xl:grid-cols-2 xl:gap-10">
          <div class="grid content-start gap-5 md:grid-cols-2">
            <div>
              <label :for="`adm-p-${i}-name`" class="field-label">Nombre</label>
              <input :id="`adm-p-${i}-name`" v-model="p.name" class="field" maxlength="100" />
            </div>
            <div>
              <label :for="`adm-p-${i}-cat`" class="field-label">Categoría</label>
              <input :id="`adm-p-${i}-cat`" v-model="p.category" class="field" maxlength="60" list="adm-categories" />
            </div>
            <div class="md:col-span-2">
              <label :for="`adm-p-${i}-sum`" class="field-label">Descripción corta</label>
              <textarea :id="`adm-p-${i}-sum`" v-model="p.summary" class="field resize-y" rows="2" maxlength="300" />
            </div>
            <div>
              <label :for="`adm-p-${i}-inc`" class="field-label">Incluye (uno por renglón)</label>
              <textarea
                :id="`adm-p-${i}-inc`"
                :value="includesText(p)"
                class="field resize-y"
                rows="4"
                @change="setIncludes(p, ($event.target as HTMLTextAreaElement).value)"
              />
            </div>
            <div class="grid content-start gap-5">
              <div>
                <label :for="`adm-p-${i}-img`" class="field-label">Imagen</label>
                <div class="flex gap-3">
                  <input
                    :id="`adm-p-${i}-img`"
                    :value="p.image ?? ''"
                    class="field mono sm:!text-[0.82rem]"
                    list="adm-images"
                    placeholder="/img/products/…"
                    :aria-describedby="`adm-p-${i}-img-hint`"
                    @change="p.image = ($event.target as HTMLInputElement).value.trim() || null"
                  />
                  <span class="grid h-[50px] w-9 shrink-0 place-items-center overflow-hidden rounded-[6px] border border-line bg-paper-2">
                    <img v-if="p.image && imageOk[p.image] !== false" :src="p.image" alt="" class="h-full w-full object-cover" @error="imageOk[p.image!] = false" @load="imageOk[p.image!] = true" />
                    <ImageOff v-else :size="13" class="text-fg-3" aria-hidden="true" />
                  </span>
                </div>
                <p :id="`adm-p-${i}-img-hint`" class="mt-1.5 text-xs text-fg-3">
                  Ruta dentro de /public que empiece con /img/.
                  <span v-if="p.image && imageOk[p.image] === false" class="text-fg">No encontramos esa imagen.</span>
                </p>
              </div>
              <AdminNumber :id="`adm-p-${i}-max`" v-model="p.maxQty" label="Cantidad máxima por pedido" :min="1" :max="999" step="1" />
            </div>
          </div>

          <!-- Precios -->
          <fieldset class="mt-6 xl:mt-0">
            <legend class="text-sm font-medium text-fg">Opciones y precios <span class="font-normal text-fg-3">(IVA incluido)</span></legend>
            <div class="mt-3 space-y-3">
              <div
                v-for="(v, j) in p.variants"
                :key="j"
                class="grid grid-cols-[minmax(0,1fr)_auto] gap-3 rounded-[12px] border border-line p-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_140px_auto] sm:items-end"
              >
                <div class="col-span-2 sm:col-span-1">
                  <label :for="`adm-p-${i}-v-${j}-l`" class="field-label">Nombre de la opción</label>
                  <input :id="`adm-p-${i}-v-${j}-l`" v-model="v.label" class="field" maxlength="80" />
                </div>
                <div>
                  <label :for="`adm-p-${i}-v-${j}-id`" class="field-label">Clave</label>
                  <input :id="`adm-p-${i}-v-${j}-id`" v-model="v.id" class="field mono sm:!text-[0.82rem]" maxlength="60" pattern="[a-z0-9][a-z0-9-]*" />
                </div>
                <AdminNumber :id="`adm-p-${i}-v-${j}-p`" v-model="v.price" label="Precio" prefix="$" :min="1" />
                <button
                  type="button"
                  class="grid h-[50px] w-11 place-items-center self-end rounded-[10px] border border-line-2 text-fg-3 hover:text-fg disabled:opacity-30"
                  :disabled="p.variants.length <= 1"
                  :aria-label="`Quitar opción ${v.label}`"
                  @click="p.variants.splice(j, 1)"
                >
                  <Trash2 :size="15" aria-hidden="true" />
                </button>
              </div>
            </div>
            <button type="button" class="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-fg-2 hover:text-fg" @click="addVariant(p)">
              <Plus :size="15" aria-hidden="true" /> Agregar opción de precio
            </button>
          </fieldset>
          </div>

          <div class="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-line pt-5">
            <div class="w-full max-w-[280px]">
              <label :for="`adm-p-${i}-id`" class="field-label">Clave del paquete</label>
              <input :id="`adm-p-${i}-id`" v-model="p.id" class="field mono sm:!text-[0.82rem]" maxlength="60" :aria-describedby="`adm-p-${i}-id-hint`" />
              <p :id="`adm-p-${i}-id-hint`" class="mt-1.5 text-xs text-fg-3">Minúsculas, números y guiones. Cambiarla vacía los carritos que lo tengan.</p>
            </div>
            <button type="button" class="inline-flex min-h-11 items-center gap-2 rounded-[10px] px-3 text-sm text-fg-2 hover:text-fg" @click="removeProduct(i)">
              <Trash2 :size="15" aria-hidden="true" /> Eliminar paquete
            </button>
          </div>
        </div>
      </li>
    </ul>

    <datalist id="adm-categories">
      <option v-for="c in categories" :key="c" :value="c" />
    </datalist>
    <datalist id="adm-images">
      <option v-for="src in KNOWN_IMAGES" :key="src" :value="src" />
    </datalist>
  </div>
</template>
