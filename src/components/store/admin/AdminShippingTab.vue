<script setup lang="ts">
import { computed, ref } from 'vue'
import { LoaderCircle, LocateFixed, Plus, Trash2 } from '@lucide/vue'
import AdminSwitch from '@/components/store/admin/AdminSwitch.vue'
import AdminNumber from '@/components/store/admin/AdminNumber.vue'
import { price, type AdminStoreConfig } from '@/services/storeApi'
import { previewTier } from '@/utils/storePricing'

const props = defineProps<{ config: AdminStoreConfig }>()
const s = computed(() => props.config.shipping)

const sortedTiers = computed(() => [...s.value.tiers].sort((a, b) => a.upToKm - b.upToKm))

function addTier() {
  const last = sortedTiers.value.at(-1)
  s.value.tiers.push({ upToKm: (last?.upToKm ?? 0) + 20, cost: (last?.cost ?? 0) + 60, label: '' })
}

function addZone() {
  let n = s.value.zones.length + 1
  while (s.value.zones.some((z) => z.id === `zona-${n}`)) n++
  s.value.zones.push({ id: `zona-${n}`, name: `Zona ${n}`, lat: s.value.origin.lat, lng: s.value.origin.lng })
}

const zonePreview = (z: { lat: number; lng: number }) => previewTier(s.value.origin, z, s.value.roadFactor, s.value.tiers)

const locating = ref(false)
const locateError = ref('')
function originFromDevice() {
  if (!('geolocation' in navigator)) {
    locateError.value = 'Este navegador no permite obtener la ubicación.'
    return
  }
  locating.value = true
  locateError.value = ''
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      s.value.origin.lat = Number(pos.coords.latitude.toFixed(5))
      s.value.origin.lng = Number(pos.coords.longitude.toFixed(5))
      locating.value = false
    },
    () => {
      locating.value = false
      locateError.value = 'No pudimos obtener la ubicación. Escribe las coordenadas a mano (clic derecho en Google Maps → copiar coordenadas).'
    },
    { enableHighAccuracy: true, timeout: 15000 },
  )
}
</script>

<template>
  <div class="space-y-6">
    <!-- Origen -->
    <section class="panel p-5 sm:p-6" aria-labelledby="adm-origin">
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="adm-origin" class="font-semibold text-fg">Punto de salida</h2>
          <p class="mt-1 max-w-[60ch] text-sm text-fg-3">Desde aquí se mide la distancia de cada entrega. Las coordenadas no se muestran al público; sólo el nombre.</p>
        </div>
        <button type="button" class="btn btn-line btn-sm btn-plain" :disabled="locating" @click="originFromDevice">
          <LoaderCircle v-if="locating" :size="15" class="animate-spin" aria-hidden="true" />
          <LocateFixed v-else :size="15" aria-hidden="true" />
          Usar la ubicación de este equipo
        </button>
      </div>
      <p v-if="locateError" class="mt-3 text-sm text-fg" role="alert">{{ locateError }}</p>
      <div class="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div class="sm:col-span-2">
          <label for="adm-o-label" class="field-label">Nombre visible</label>
          <input id="adm-o-label" v-model="s.origin.label" class="field" maxlength="80" />
        </div>
        <AdminNumber id="adm-o-lat" v-model="s.origin.lat" label="Latitud" step="0.0001" :min="-90" :max="90" />
        <AdminNumber id="adm-o-lng" v-model="s.origin.lng" label="Longitud" step="0.0001" :min="-180" :max="180" />
        <AdminNumber
          id="adm-o-road"
          v-model="s.roadFactor"
          label="Factor de carretera"
          step="0.05"
          :min="1"
          :max="3"
          hint="Convierte la línea recta en distancia por carretera. 1.3 = 30% más."
        />
        <AdminNumber
          id="adm-o-free"
          v-model="s.freeOver"
          label="Envío gratis desde"
          prefix="$"
          :min="0"
          step="1"
          hint="Subtotal de productos. 0 = desactivado."
        />
        <div class="sm:col-span-2 lg:pt-6">
          <AdminSwitch id="adm-free-nat" v-model="s.freeOverAppliesToNational" label="El envío gratis también aplica a envíos nacionales" />
        </div>
      </div>
    </section>

    <div class="grid gap-6 lg:grid-cols-2">
      <!-- Recoger -->
      <section class="panel p-5 sm:p-6" aria-labelledby="adm-pickup">
        <h2 id="adm-pickup" class="font-semibold text-fg">Recoger con DASTI</h2>
        <div class="mt-4 space-y-4">
          <AdminSwitch id="adm-pickup-on" v-model="s.pickup.enabled" label="Ofrecer recolección" />
          <div>
            <label for="adm-pickup-label" class="field-label">Nombre de la opción</label>
            <input id="adm-pickup-label" v-model="s.pickup.label" class="field" maxlength="80" />
          </div>
          <div>
            <label for="adm-pickup-ins" class="field-label">Instrucciones para el cliente</label>
            <textarea id="adm-pickup-ins" v-model="s.pickup.instructions" class="field resize-y" rows="3" maxlength="400" />
          </div>
        </div>
      </section>

      <!-- Nacional -->
      <section class="panel p-5 sm:p-6" aria-labelledby="adm-national">
        <h2 id="adm-national" class="font-semibold text-fg">Envío nacional</h2>
        <div class="mt-4 space-y-4">
          <AdminSwitch id="adm-nat-on" v-model="s.national.enabled" label="Ofrecer envío por paquetería" />
          <div>
            <label for="adm-nat-label" class="field-label">Nombre de la opción</label>
            <input id="adm-nat-label" v-model="s.national.label" class="field" maxlength="80" />
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <AdminNumber id="adm-nat-cost" v-model="s.national.cost" label="Costo" prefix="$" :min="0" step="1" />
            <div>
              <label for="adm-nat-eta" class="field-label">Tiempo estimado</label>
              <input id="adm-nat-eta" v-model="s.national.eta" class="field" maxlength="120" />
            </div>
          </div>
        </div>
      </section>
    </div>

    <!-- Entrega por distancia -->
    <section class="panel p-5 sm:p-6" aria-labelledby="adm-delivery">
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="adm-delivery" class="font-semibold text-fg">Entrega a domicilio por distancia</h2>
          <p class="mt-1 max-w-[60ch] text-sm text-fg-3">
            Cada rango cubre hasta la distancia indicada. Más allá del último rango no se ofrece entrega local.
          </p>
        </div>
        <div class="w-full sm:w-auto sm:min-w-[260px]">
          <AdminSwitch id="adm-del-on" v-model="s.delivery.enabled" label="Ofrecer entrega a domicilio" />
        </div>
      </div>
      <div class="mt-4 max-w-md">
        <label for="adm-del-label" class="field-label">Nombre de la opción</label>
        <input id="adm-del-label" v-model="s.delivery.label" class="field" maxlength="80" />
      </div>

      <div class="mt-6 space-y-3">
        <div
          v-for="(t, i) in s.tiers"
          :key="i"
          class="grid grid-cols-2 gap-3 rounded-[12px] border border-line p-3 sm:grid-cols-[140px_140px_minmax(0,1fr)_auto] sm:items-end"
        >
          <AdminNumber :id="`adm-tier-${i}-km`" v-model="t.upToKm" label="Hasta" suffix="km" :min="0.1" step="1" />
          <AdminNumber :id="`adm-tier-${i}-cost`" v-model="t.cost" label="Costo" prefix="$" :min="0" step="1" />
          <div class="col-span-2 sm:col-span-1">
            <label :for="`adm-tier-${i}-label`" class="field-label">Nombre (lo ve el cliente)</label>
            <input :id="`adm-tier-${i}-label`" v-model="t.label" class="field" maxlength="60" placeholder="Ej. Zona metropolitana" />
          </div>
          <button
            type="button"
            class="col-span-2 inline-flex h-11 items-center justify-center gap-2 self-end rounded-[10px] border border-line-2 px-3 text-sm text-fg-3 hover:text-fg sm:col-span-1 sm:h-[50px] sm:w-11 sm:px-0"
            :aria-label="`Quitar rango hasta ${t.upToKm} km`"
            @click="s.tiers.splice(i, 1)"
          >
            <Trash2 :size="15" aria-hidden="true" /><span class="sm:hidden">Quitar rango</span>
          </button>
        </div>
      </div>
      <button type="button" class="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-fg-2 hover:text-fg" @click="addTier">
        <Plus :size="15" aria-hidden="true" /> Agregar rango
      </button>
      <p class="mt-1 text-xs text-fg-3">Al guardar, los rangos se ordenan de menor a mayor distancia.</p>
    </section>

    <!-- Zonas -->
    <section class="panel p-5 sm:p-6" aria-labelledby="adm-zones">
      <h2 id="adm-zones" class="font-semibold text-fg">Municipios en la lista</h2>
      <p class="mt-1 max-w-[64ch] text-sm text-fg-3">
        El cliente puede elegir uno en lugar de compartir su ubicación. Se usa el centro aproximado del municipio; la
        columna de la derecha muestra qué rango le tocaría con la configuración actual.
      </p>

      <div class="mt-5 hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_120px_120px_minmax(0,1fr)_44px] gap-3 px-1 text-xs text-fg-3 lg:grid">
        <span>Nombre</span><span>Clave</span><span>Latitud</span><span>Longitud</span><span>Resultado</span><span class="sr-only">Quitar</span>
      </div>
      <ul class="mt-2 space-y-3 lg:space-y-2">
        <li
          v-for="(z, i) in s.zones"
          :key="i"
          class="grid grid-cols-2 gap-3 rounded-[12px] border border-line p-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_120px_120px_minmax(0,1fr)_44px] lg:items-center lg:rounded-none lg:border-0 lg:border-b lg:p-1 lg:pb-2"
        >
          <div class="col-span-2 lg:col-span-1">
            <label :for="`adm-z-${i}-n`" class="field-label lg:sr-only">Nombre</label>
            <input :id="`adm-z-${i}-n`" v-model="z.name" class="field" maxlength="60" />
          </div>
          <div class="col-span-2 lg:col-span-1">
            <label :for="`adm-z-${i}-id`" class="field-label lg:sr-only">Clave</label>
            <input :id="`adm-z-${i}-id`" v-model="z.id" class="field mono sm:!text-[0.82rem]" maxlength="60" />
          </div>
          <div>
            <label :for="`adm-z-${i}-lat`" class="field-label lg:sr-only">Latitud</label>
            <input :id="`adm-z-${i}-lat`" v-model.number="z.lat" type="number" step="0.0001" class="field tabular" />
          </div>
          <div>
            <label :for="`adm-z-${i}-lng`" class="field-label lg:sr-only">Longitud</label>
            <input :id="`adm-z-${i}-lng`" v-model.number="z.lng" type="number" step="0.0001" class="field tabular" />
          </div>
          <p class="text-sm text-fg-2">
            <span class="tabular">~{{ Math.round(zonePreview(z).km) }} km</span> ·
            <template v-if="zonePreview(z).tier">{{ zonePreview(z).tier!.cost === 0 ? 'Gratis' : price(zonePreview(z).tier!.cost) }}</template>
            <span v-else class="text-fg">Fuera de rango</span>
          </p>
          <button
            type="button"
            class="grid h-11 w-11 place-items-center justify-self-end rounded-[10px] text-fg-3 hover:text-fg"
            :aria-label="`Quitar ${z.name}`"
            @click="s.zones.splice(i, 1)"
          >
            <Trash2 :size="15" aria-hidden="true" />
          </button>
        </li>
      </ul>
      <button type="button" class="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-fg-2 hover:text-fg" @click="addZone">
        <Plus :size="15" aria-hidden="true" /> Agregar municipio
      </button>
    </section>
  </div>
</template>
