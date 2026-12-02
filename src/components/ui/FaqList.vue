<script setup lang="ts">
import { ref, useId } from 'vue'
import { Plus } from '@lucide/vue'

/**
 * Acordeón accesible reutilizable (patrón APG):
 * botón con aria-expanded/aria-controls dentro de un encabezado, panel con
 * role="region" e `inert` cuando está cerrado. ↑/↓/Inicio/Fin recorren
 * las preguntas; Enter/Espacio las abren (nativo del botón).
 */
withDefaults(
  defineProps<{
    items: { q: string; a: string }[]
    inverse?: boolean
  }>(),
  { inverse: false },
)

const open = ref<number | null>(0)
const uid = useId()
const toggle = (i: number) => {
  open.value = open.value === i ? null : i
}

const list = ref<HTMLElement>()
const onKey = (e: KeyboardEvent) => {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
  const buttons = Array.from(list.value?.querySelectorAll<HTMLButtonElement>('[data-faq-trigger]') ?? [])
  const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
  if (i < 0) return
  e.preventDefault()
  const last = buttons.length - 1
  const next = e.key === 'Home' ? 0 : e.key === 'End' ? last : e.key === 'ArrowDown' ? (i === last ? 0 : i + 1) : i === 0 ? last : i - 1
  buttons[next].focus()
}
</script>

<template>
  <ul ref="list" class="border-t" :class="inverse ? 'border-ink-line' : 'border-line'" @keydown="onKey">
    <li v-for="(item, i) in items" :key="item.q" class="border-b" :class="inverse ? 'border-ink-line' : 'border-line'">
      <h3>
        <button
          :id="`${uid}-q-${i}`"
          type="button"
          data-faq-trigger
          class="faq-trigger group flex min-h-[64px] w-full items-start justify-between gap-6 py-5 text-left sm:py-6"
          :aria-expanded="open === i"
          :aria-controls="`${uid}-a-${i}`"
          @click="toggle(i)"
        >
          <span
            class="text-[1.02rem] font-medium leading-snug transition-colors duration-200 sm:text-lg"
            :class="inverse ? 'text-on-ink' : open === i ? 'text-fg' : 'text-fg group-hover:text-accent'"
          >
            {{ item.q }}
          </span>
          <span
            class="faq-icon mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-[8px] border"
            :class="[
              inverse ? 'border-ink-line text-on-ink' : 'border-line-2 text-fg',
              open === i ? (inverse ? 'is-open !border-signal !text-signal' : 'is-open !border-accent !text-accent') : '',
            ]"
            aria-hidden="true"
          >
            <Plus :size="15" />
          </span>
        </button>
      </h3>
      <div
        :id="`${uid}-a-${i}`"
        role="region"
        :aria-labelledby="`${uid}-q-${i}`"
        :inert="open !== i || undefined"
        class="grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
        :style="{ gridTemplateRows: open === i ? '1fr' : '0fr' }"
      >
        <div class="min-h-0 overflow-hidden">
          <p
            class="faq-answer max-w-3xl pb-7 pr-12 text-[0.97rem] leading-relaxed"
            :class="[inverse ? 'text-on-ink-2' : 'text-fg-2', open === i ? 'is-open' : '']"
          >
            {{ item.a }}
          </p>
        </div>
      </div>
    </li>
  </ul>
</template>

<style scoped>
.faq-icon { transition: transform 0.4s var(--ease-out), border-color 0.25s ease, color 0.25s ease; }
.faq-icon.is-open { transform: rotate(45deg); }
.faq-answer { opacity: 0; transform: translate3d(0, -4px, 0); transition: opacity 0.3s ease, transform 0.45s var(--ease-out); }
.faq-answer.is-open { opacity: 1; transform: none; transition-delay: 0.08s; }
</style>
