<script setup lang="ts">
import HeroVoxel from '@/components/home/HeroVoxel.vue'
import StoryManifesto from '@/components/home/story/StoryManifesto.vue'
import StoryServicesIndex from '@/components/home/story/StoryServicesIndex.vue'
import StoryMarquee from '@/components/home/story/StoryMarquee.vue'
import StoryWork from '@/components/home/story/StoryWork.vue'
import StoryPlayground from '@/components/home/story/StoryPlayground.vue'
import StoryProcessZoom from '@/components/home/story/StoryProcessZoom.vue'
import HomeNfc from '@/components/home/HomeNfc.vue'
import HomeAlliances from '@/components/home/HomeAlliances.vue'
import HomeCta from '@/components/home/HomeCta.vue'

/**
 * Inicio cinematográfico: cada capítulo sorprende con un movimiento distinto
 * al bajar. El detalle de cada servicio vive en /servicios.
 */
</script>

<template>
  <div>
    <!-- 0. Bloques 3D que arman «DASTI» (fija con el scroll) -->
    <HeroVoxel />
    <div data-after-hero>
      <!-- 1. Manifiesto: las palabras se encienden con el scroll -->
      <StoryManifesto />
      <!-- 2. Servicios como índice tipográfico; foto del área activa en su columna -->
      <StoryServicesIndex />
      <!-- 3. Texto gigante que corre con la velocidad del scroll -->
      <StoryMarquee />
      <!-- 4. Proyectos: los tres sitios publicados -->
      <StoryWork />
      <!-- 5. Cómo trabajamos: escenas a pantalla completa, como un video corto -->
      <StoryProcessZoom />
      <!-- 6. Tarjetas NFC con su vitrina 3D -->
      <HomeNfc />
      <!-- 7. Aliados -->
      <HomeAlliances />
      <!-- 8. Redes de DASTI: piezas con física que se pueden aventar -->
      <StoryPlayground />
      <!-- 9. Cierre «¿Qué necesita tu empresa hoy?» con su figura 3D -->
      <HomeCta />
    </div>
  </div>
</template>
