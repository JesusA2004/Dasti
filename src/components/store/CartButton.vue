<script setup lang="ts">
import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ShoppingBag } from '@lucide/vue'
import { useCartStore } from '@/stores/cart'

/**
 * Botón de carrito con contador. Pensado para la barra de navegación:
 * en /tienda abre el panel del carrito; en cualquier otra página lleva a
 * /tienda?carrito=1, que lo abre al cargar.
 */
withDefaults(defineProps<{ showLabel?: boolean }>(), { showLabel: false })

const cart = useCartStore()
const route = useRoute()
const router = useRouter()

onMounted(() => {
  // Valida el carrito guardado sin bloquear (actualiza el contador si algo cambió)
  if (cart.items.length) void cart.loadConfig()
})

function onClick() {
  if (route.path === '/tienda') cart.openDrawer()
  else void router.push({ path: '/tienda', query: { carrito: '1' } })
}
</script>

<template>
  <button
    type="button"
    class="relative inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-[12px] border border-line-2 bg-surface px-3 text-sm font-medium text-fg transition-colors hover:border-fg-3"
    :aria-label="cart.count ? `Carrito: ${cart.count} ${cart.count === 1 ? 'artículo' : 'artículos'}` : 'Carrito vacío'"
    aria-haspopup="dialog"
    @click="onClick"
  >
    <ShoppingBag :size="18" aria-hidden="true" />
    <span v-if="showLabel">Carrito</span>
    <span
      v-if="cart.count"
      class="mono tabular grid h-5 min-w-5 place-items-center rounded-[6px] bg-accent px-1 text-[0.7rem] font-semibold leading-none text-white"
      aria-hidden="true"
    >{{ cart.count > 99 ? '99+' : cart.count }}</span>
  </button>
</template>
