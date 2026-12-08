<script setup lang="ts">
import { ArrowUpRight } from '@lucide/vue'
import SystemsCatalog from '@/components/projects/SystemsCatalog.vue'
import { dastiSystems } from '@/data/dastiSystems'

/** /sistemas — los sistemas propios de DASTI, con enlace a la página de cada uno. */
const ready = dastiSystems.filter((s) => s.status === 'listo').length
</script>

<template>
  <div class="pt-[96px]">
    <section class="shell pb-4 pt-10 sm:pt-16" aria-labelledby="sys-title">
      <h1 id="sys-title" class="sys-title">
        <span class="line-mask"><span style="--d: 120ms">Sistemas para empresas,</span></span>
        <span class="line-mask"><span style="--d: 200ms">hechos por DASTI.</span></span>
      </h1>
      <div class="mt-8 grid gap-6 lg:grid-cols-12 lg:items-end">
        <p class="lead animate-rise lg:col-span-7" style="--d: 320ms">
          Software propio para seguridad privada, colegios, recursos humanos, asistencias, inventarios, punto de venta,
          facturación y más. {{ ready }} ya trabajan con clientes y el resto los estamos construyendo.
        </p>
        <div class="animate-rise flex flex-wrap gap-2.5 lg:col-span-5 lg:justify-end" style="--d: 400ms">
          <RouterLink to="/contacto" class="btn btn-black">Contarnos qué necesitas <span class="btn-orb"><ArrowUpRight :size="16" /></span></RouterLink>
        </div>
      </div>
    </section>
    <SystemsCatalog />
  </div>
</template>

<style scoped>
.sys-title {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(2.6rem, 1rem + 6vw, 8rem);
  line-height: 0.94;
  letter-spacing: -0.06em;
  color: var(--c-fg);
}
.sys-title .line-mask { display: block; }
</style>
