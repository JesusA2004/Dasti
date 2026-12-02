<script setup lang="ts">
import InteractiveHero from '@/components/InteractiveHero.vue'
import HomeSolutions from '@/components/home/HomeSolutions.vue'
import HomeProcess from '@/components/home/HomeProcess.vue'
import HomeNfc from '@/components/home/HomeNfc.vue'
import HomeProjects from '@/components/home/HomeProjects.vue'
import HomeAbout from '@/components/home/HomeAbout.vue'
import HomeAlliances from '@/components/home/HomeAlliances.vue'
import HomeCta from '@/components/home/HomeCta.vue'
</script>

<template>
  <div>
    <!-- 1. Hero claro: h1 con «Desarrollo y aplicación de soluciones en TI», foto + plano vivo de sistemas -->
    <InteractiveHero />
    <!-- 2. Servicios de TI (protagonista): seis áreas a la vista + detalle interactivo con figura y foto -->
    <HomeSolutions />
    <!-- 3. Cómo trabajamos: diagrama fijo + fotos por paso; la banda cambia de color con el paso -->
    <HomeProcess />
    <!-- 4. Proyectos: casos en preparación (tranquila, editorial) -->
    <HomeProjects />
    <!-- 5. Producto DASTI: tarjetas NFC, banda compacta y clara con fotos reales -->
    <HomeNfc />
    <!-- 6. Acerca de DASTI: banda suave, esquema de cobertura + foto -->
    <div class="pt-6"><HomeAbout /></div>
    <!-- 7. Alianzas (tranquila, compacta) -->
    <HomeAlliances />
    <!-- 8. Cierre: cotizar o escribir por WhatsApp (único bloque de contraste) -->
    <HomeCta />
  </div>
</template>
