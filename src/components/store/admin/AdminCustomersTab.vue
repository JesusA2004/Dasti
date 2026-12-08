<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { LoaderCircle, RefreshCw, Search } from '@lucide/vue'
import { storeApi, StoreApiError, type AdminCustomer } from '@/services/storeApi'

const props = defineProps<{ token: string }>()
const emit = defineEmits<{ unauthorized: [message: string] }>()

const customers = ref<AdminCustomer[]>([])
const loading = ref(false)
const error = ref('')
const q = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    customers.value = await storeApi.getAdminCustomers(props.token)
  } catch (e) {
    const err = e as StoreApiError
    if (err.status === 401) emit('unauthorized', err.message)
    else error.value = err.message
  } finally {
    loading.value = false
  }
}

const filtered = computed(() => {
  const t = q.value.trim().toLowerCase()
  const list = [...customers.value].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  if (!t) return list
  return list.filter((c) => `${c.name} ${c.email} ${c.phone}`.toLowerCase().includes(t))
})

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })

onMounted(load)
</script>

<template>
  <section aria-labelledby="adm-customers">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 id="adm-customers" class="font-semibold text-fg">Clientes con cuenta <span class="tabular font-normal text-fg-3">({{ customers.length }})</span></h2>
        <p class="mt-1 text-sm text-fg-3">Personas que crearon su cuenta en la tienda. «Compras» cuenta pedidos pagados con su cuenta o su correo.</p>
      </div>
      <button type="button" class="btn btn-line btn-sm btn-plain" :disabled="loading" @click="load">
        <LoaderCircle v-if="loading" :size="15" class="animate-spin" aria-hidden="true" />
        <RefreshCw v-else :size="15" aria-hidden="true" />
        Actualizar
      </button>
    </div>

    <div class="relative mt-5 max-w-sm">
      <label for="adm-cust-q" class="sr-only">Buscar cliente</label>
      <Search :size="16" class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fg-3" aria-hidden="true" />
      <input id="adm-cust-q" v-model="q" type="search" class="field !pl-10" placeholder="Buscar por nombre, correo o teléfono" autocomplete="off" />
    </div>

    <p v-if="error" class="mt-4 text-sm text-fg" role="alert">{{ error }}</p>

    <div v-if="loading && !customers.length" class="panel mt-5 flex items-center justify-center gap-3 p-8 text-sm text-fg-2" role="status">
      <LoaderCircle :size="16" class="animate-spin" aria-hidden="true" /> Cargando clientes…
    </div>
    <div v-else-if="!filtered.length && !error" class="panel mt-5 p-8 text-center text-sm text-fg-3">
      {{ customers.length ? 'Ningún cliente coincide con la búsqueda.' : 'Todavía nadie ha creado su cuenta.' }}
    </div>

    <div v-else-if="filtered.length" class="panel mt-5 overflow-hidden">
      <div class="hidden grid-cols-[minmax(0,1.2fr)_minmax(0,1.4fr)_130px_120px_80px] gap-4 border-b border-line px-5 py-3 text-xs text-fg-3 lg:grid">
        <span>Nombre</span><span>Correo</span><span>Teléfono</span><span>Alta</span><span class="text-right">Compras</span>
      </div>
      <ul class="divide-y divide-line">
        <li
          v-for="c in filtered"
          :key="c.id"
          class="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-0.5 px-4 py-4 text-sm sm:px-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1.4fr)_130px_120px_80px] lg:items-center"
        >
          <span class="truncate font-medium text-fg">{{ c.name }}</span>
          <span class="tabular text-right text-fg lg:order-last">{{ c.paidOrders }}<span class="text-fg-3 lg:hidden"> compras</span></span>
          <span class="min-w-0 truncate text-fg-2 max-lg:col-span-2">
            <a :href="`mailto:${c.email}`" class="underline-offset-4 hover:underline">{{ c.email }}</a>
            <span v-if="!c.emailVerified" class="ml-1.5 text-xs text-fg-3">(sin confirmar)</span>
          </span>
          <span class="tabular text-fg-2 max-lg:col-span-2">
            <a v-if="c.phone" :href="`tel:${c.phone}`" class="underline-offset-4 hover:underline">{{ c.phone }}</a>
            <span v-else class="text-fg-3">—</span>
          </span>
          <span class="tabular text-fg-3 max-lg:col-span-2">{{ fmtDate(c.createdAt) }}</span>
        </li>
      </ul>
    </div>
  </section>
</template>
