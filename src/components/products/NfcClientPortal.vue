<script setup lang="ts">
import { ArrowUpRight, Nfc } from '@lucide/vue'

/**
 * Enlace al portal oficial de clientes NFC (redirecciones.dasti.cloud).
 * Es un sistema aparte de la tienda, con su propio acceso: aquí sólo lo
 * explicamos y enlazamos (pestaña nueva).
 * - variant 'block': bloque con fondo cálido (página NFC, Mi cuenta).
 * - variant 'compact': texto + enlace, para columnas estrechas (pedido).
 */
withDefaults(defineProps<{ variant?: 'block' | 'compact'; headingLevel?: 'h2' | 'h3' }>(), {
  variant: 'block',
  headingLevel: 'h3',
})

const PORTAL_URL = 'https://redirecciones.dasti.cloud'
</script>

<template>
  <aside class="nfc-portal" :class="`is-${variant}`" aria-label="Portal de clientes de tarjetas NFC">
    <span class="nfc-portal__icon" aria-hidden="true"><Nfc :size="20" :stroke-width="1.8" /></span>
    <div class="min-w-0">
      <component :is="headingLevel" class="font-semibold text-fg" :class="variant === 'block' ? 'text-[1.05rem]' : 'text-[0.95rem]'">
        ¿Ya tienes tarjetas NFC de DASTI?
      </component>
      <p class="mt-1.5 text-sm leading-relaxed text-fg-2">
        Cambia a dónde lleva cada tarjeta —tu WhatsApp, tus reseñas, tu menú— en
        <span class="whitespace-nowrap font-medium text-fg">redirecciones.dasti.cloud</span>.
        Es un sistema aparte, con su propio usuario y contraseña; no es tu cuenta de la tienda.
      </p>
      <a
        :href="PORTAL_URL"
        target="_blank"
        rel="noopener noreferrer"
        class="btn btn-line btn-sm btn-plain mt-4"
      >
        Administra tus tarjetas NFC
        <ArrowUpRight :size="15" aria-hidden="true" />
        <span class="sr-only">(se abre en otra pestaña)</span>
      </a>
    </div>
  </aside>
</template>

<style scoped>
.nfc-portal {
  display: flex;
  gap: 14px;
  align-items: flex-start;
}
.nfc-portal.is-block {
  border-radius: var(--r-lg);
  background: var(--c-wood-soft);
  padding: clamp(18px, 3vw, 26px);
}
.nfc-portal.is-compact {
  border-top: 1px solid var(--c-line);
  padding-top: 20px;
}
.nfc-portal__icon {
  display: inline-grid;
  place-items: center;
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border-radius: 10px;
  background: var(--c-surface);
  color: var(--c-wood);
}
.is-compact .nfc-portal__icon { background: var(--c-wood-soft); }
</style>
