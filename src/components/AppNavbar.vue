<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { ArrowUpRight, ChevronDown, PackageSearch, UserRound, X } from '@lucide/vue'
import ThemeSelector from '@/components/ThemeSelector.vue'
import CartButton from '@/components/store/CartButton.vue'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import { mainNav, quoterCta, type NavItem } from '@/data/navigation'
import { buildWhatsAppUrl, CONTACT_CONFIG } from '@/config/contact'
import { useAccountStore } from '@/stores/account'

/**
 * Navegación principal.
 * - Barra compacta de 64px; al pasar 24px de scroll se vuelve sólida con hairline.
 * - Se oculta al bajar (lejos del inicio) y reaparece al subir; nunca si hay un
 *   menú abierto o el foco está dentro de la barra.
 * - Todo se genera desde src/data/navigation.ts (nuevos elementos aparecen solos).
 */
const route = useRoute()
const account = useAccountStore()
/** «Mi cuenta»: con sesión lleva directo a los pedidos */
const accountHref = computed(() => (account.loggedIn ? '/cuenta/pedidos' : '/cuenta'))
const accountLabel = computed(() => (account.loggedIn && account.firstName ? account.firstName : 'Mi cuenta'))
const accountAria = computed(() => (account.loggedIn ? `Mi cuenta, sesión de ${account.firstName}` : 'Mi cuenta: iniciar sesión o crear cuenta'))

const isScrolled = ref(false)
const isHidden = ref(false)
const isMenuOpen = ref(false)
const openDropdown = ref<string | null>(null)

const barRef = ref<HTMLElement>()
const sheetRef = ref<HTMLElement>()
const menuBtnRef = ref<HTMLButtonElement>()
const closeBtnRef = ref<HTMLButtonElement>()
const triggerRefs = new Map<string, HTMLButtonElement>()
const panelRefs = new Map<string, HTMLElement>()

const whatsappUrl = buildWhatsAppUrl('Hola, me interesa recibir asesoría de DASTI para una solución en TI.')

const isActive = (href: string) => (href === '/' ? route.path === '/' : route.path === href || route.path.startsWith(`${href}/`))
/** Enlaces del menú hacia otros sistemas (p. ej. el portal NFC) abren en otra pestaña. */
const isExternal = (href: string) => /^https?:\/\//.test(href)
const linkAttrs = (href: string) =>
  isExternal(href) ? { href, target: '_blank', rel: 'noopener noreferrer' } : { to: href }
const isItemActive = (item: NavItem) => isActive(item.href) || !!item.children?.some((c) => isActive(c.href))
/** aria-current sólo en la coincidencia exacta; el padre activo se marca visualmente. */
const currentFor = (href: string) => (route.path === href ? 'page' : undefined)

/* ── Scroll ── */
let raf = 0
let lastY = 0
const onScroll = () => {
  if (raf) return
  raf = requestAnimationFrame(() => {
    raf = 0
    const y = Math.max(0, window.scrollY)
    isScrolled.value = y > 24
    const focusInside = !!barRef.value?.contains(document.activeElement)
    if (y < 320 || isMenuOpen.value || openDropdown.value || focusInside) isHidden.value = false
    else if (y > lastY + 6) isHidden.value = true
    else if (y < lastY - 6) isHidden.value = false
    lastY = y
  })
}

/* ── Desplegables (clic, teclado y hover con mouse) ── */
let hoverTimer = 0
const setTrigger = (name: string) => (el: unknown) => {
  if (el instanceof HTMLButtonElement) triggerRefs.set(name, el)
}
const setPanel = (name: string) => (el: unknown) => {
  if (el instanceof HTMLElement) panelRefs.set(name, el)
}
const panelLinks = (name: string) => Array.from(panelRefs.get(name)?.querySelectorAll<HTMLElement>('a[href]') ?? [])

const toggleDropdown = (name: string) => {
  openDropdown.value = openDropdown.value === name ? null : name
}
const openAndFocus = async (name: string, index: number) => {
  openDropdown.value = name
  await nextTick()
  const links = panelLinks(name)
  links[(index + links.length) % links.length]?.focus()
}
const onTriggerKeydown = (e: KeyboardEvent, name: string) => {
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    openAndFocus(name, 0)
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    openAndFocus(name, -1)
  }
}
const onPanelKeydown = (e: KeyboardEvent, name: string) => {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Home' && e.key !== 'End') return
  e.preventDefault()
  const links = panelLinks(name)
  const i = links.indexOf(document.activeElement as HTMLElement)
  const next =
    e.key === 'Home' ? 0 : e.key === 'End' ? links.length - 1 : (i + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length
  links[next]?.focus()
}
const onItemFocusOut = (e: FocusEvent, name: string) => {
  const wrap = e.currentTarget as HTMLElement
  if (!wrap.contains(e.relatedTarget as Node | null) && openDropdown.value === name) openDropdown.value = null
}
const onItemPointerEnter = (e: PointerEvent, name: string) => {
  if (e.pointerType !== 'mouse') return
  window.clearTimeout(hoverTimer)
  openDropdown.value = name
}
const onItemPointerLeave = (e: PointerEvent) => {
  if (e.pointerType !== 'mouse') return
  window.clearTimeout(hoverTimer)
  hoverTimer = window.setTimeout(() => (openDropdown.value = null), 180)
}
const onDocPointerDown = (e: PointerEvent) => {
  if (openDropdown.value && !barRef.value?.contains(e.target as Node)) openDropdown.value = null
}

/* ── Menú móvil: hoja a pantalla completa con trampa de foco ── */
const openMenu = async () => {
  isMenuOpen.value = true
  await nextTick()
  closeBtnRef.value?.focus()
}
const closeMenu = (restoreFocus = false) => {
  isMenuOpen.value = false
  if (restoreFocus) nextTick(() => menuBtnRef.value?.focus())
}
watch(isMenuOpen, (open) => {
  document.documentElement.style.overflow = open ? 'hidden' : ''
})

const trapFocus = (e: KeyboardEvent) => {
  if (e.key !== 'Tab' || !sheetRef.value) return
  const items = Array.from(
    sheetRef.value.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'),
  ).filter((el) => el.offsetParent !== null)
  if (!items.length) return
  const first = items[0]
  const last = items[items.length - 1]
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault()
    last.focus()
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault()
    first.focus()
  }
}

const onKeydown = (e: KeyboardEvent) => {
  if (e.key !== 'Escape') return
  if (isMenuOpen.value) {
    closeMenu(true)
    return
  }
  if (openDropdown.value) {
    const name = openDropdown.value
    openDropdown.value = null
    triggerRefs.get(name)?.focus()
  }
}

watch(
  () => route.fullPath,
  () => {
    openDropdown.value = null
    isHidden.value = false
    if (isMenuOpen.value) closeMenu()
  },
)

const sheetItems = computed(() => mainNav)

onMounted(() => {
  void account.init()
  lastY = window.scrollY
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('keydown', onKeydown)
  document.addEventListener('pointerdown', onDocPointerDown)
  onScroll()
})
onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('keydown', onKeydown)
  document.removeEventListener('pointerdown', onDocPointerDown)
  window.clearTimeout(hoverTimer)
  if (raf) cancelAnimationFrame(raf)
  document.documentElement.style.overflow = ''
})
</script>

<template>
  <header class="fixed inset-x-0 top-0 z-50">
    <div
      ref="barRef"
      class="nav-bar"
      :class="{ 'is-scrolled': isScrolled, 'is-hidden': isHidden }"
      @focusin="isHidden = false"
    >
      <div class="shell flex h-16 items-center gap-4">
        <!-- Marca -->
        <RouterLink to="/" class="brand" aria-label="DASTI — Ir al inicio">
          <img src="/img/favicon.png" alt="" class="h-[26px] w-auto" width="24" height="26" />
          <img src="/img/logo.png" alt="DASTI" class="h-[19px] w-auto" width="50" height="19" />
        </RouterLink>

        <!-- Escritorio -->
        <nav class="ml-2 hidden min-w-0 lg:block xl:ml-10" aria-label="Navegación principal">
          <ul class="flex items-center">
            <li
              v-for="item in mainNav"
              :key="item.name"
              class="relative"
              @pointerenter="item.children && onItemPointerEnter($event, item.name)"
              @pointerleave="item.children && onItemPointerLeave($event)"
              @focusout="item.children && onItemFocusOut($event, item.name)"
            >
              <RouterLink
                v-if="!item.children"
                :to="item.href"
                class="nav-link"
                :class="{ 'is-active': isItemActive(item) }"
                :aria-current="currentFor(item.href)"
              >
                <span class="nav-label">{{ item.name }}</span>
              </RouterLink>

              <template v-else>
                <button
                  :ref="setTrigger(item.name)"
                  type="button"
                  class="nav-link"
                  :class="{ 'is-active': isItemActive(item), 'is-open': openDropdown === item.name }"
                  :aria-expanded="openDropdown === item.name"
                  :aria-controls="`nav-panel-${item.href.replace(/\W+/g, '')}`"
                  @click="toggleDropdown(item.name)"
                  @keydown="onTriggerKeydown($event, item.name)"
                >
                  <span class="nav-label">{{ item.name }}</span>
                  <ChevronDown :size="13" :stroke-width="2" class="chev" aria-hidden="true" />
                </button>

                <Transition
                  enter-active-class="transition duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  enter-from-class="opacity-0 -translate-y-1"
                  leave-active-class="transition duration-100 ease-in"
                  leave-to-class="opacity-0"
                >
                  <div
                    v-show="openDropdown === item.name"
                    :id="`nav-panel-${item.href.replace(/\W+/g, '')}`"
                    :ref="setPanel(item.name)"
                    class="absolute left-0 top-full z-10 w-[340px] pt-2"
                    @keydown="onPanelKeydown($event, item.name)"
                  >
                    <ul class="nav-panel">
                      <li v-for="child in item.children" :key="child.href + child.name">
                        <component
                          :is="isExternal(child.href) ? 'a' : RouterLink"
                          v-bind="linkAttrs(child.href)"
                          class="nav-panel-link group"
                          :aria-current="isExternal(child.href) ? undefined : currentFor(child.href)"
                        >
                          <span class="min-w-0">
                            <span class="flex items-center gap-2 text-[0.9rem] font-medium text-fg">
                              {{ child.name }}
                              <span v-if="child.badge" class="text-[0.72rem] font-medium text-accent">{{ child.badge }}</span>
                            </span>
                            <span class="mt-0.5 block text-[0.8rem] leading-snug text-fg-3">{{ child.description }}</span>
                          </span>
                          <ArrowUpRight
                            :size="15"
                            class="mt-0.5 shrink-0 text-fg-3 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-fg"
                            aria-hidden="true"
                          />
                          <span v-if="isExternal(child.href)" class="sr-only">(se abre en otra pestaña)</span>
                        </component>
                      </li>
                    </ul>
                  </div>
                </Transition>
              </template>
            </li>
          </ul>
        </nav>

        <!-- Acciones -->
        <div class="ml-auto flex items-center gap-1.5 sm:gap-2">
          <span class="hidden sm:contents"><ThemeSelector /></span>
          <RouterLink
            :to="accountHref"
            class="acct-btn"
            :class="{ 'is-active': route.path.startsWith('/cuenta') }"
            :aria-label="accountAria"
            :aria-current="route.path.startsWith('/cuenta') ? 'page' : undefined"
          >
            <UserRound :size="18" aria-hidden="true" />
            <span class="acct-label">{{ accountLabel }}</span>
          </RouterLink>
          <CartButton />
          <RouterLink :to="quoterCta.href" class="btn btn-accent btn-sm cta-btn hidden min-h-[40px] sm:inline-flex">
            Cotizar
            <span class="btn-orb cta-orb"><ArrowUpRight :size="15" /></span>
          </RouterLink>
          <button
            ref="menuBtnRef"
            type="button"
            class="menu-btn menu-btn-open"
            :aria-expanded="isMenuOpen"
            aria-controls="mobile-menu"
            aria-label="Abrir menú"
            @click="openMenu"
          >
            <span class="text-[0.84rem] font-medium">Menú</span>
            <span class="burger" aria-hidden="true"><span /><span /></span>
          </button>
        </div>
      </div>
    </div>

    <!-- Menú móvil -->
    <Transition name="sheet">
      <div
        v-if="isMenuOpen"
        id="mobile-menu"
        ref="sheetRef"
        class="fixed inset-0 z-[60] flex flex-col overflow-y-auto overscroll-contain bg-paper lg:hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Menú de navegación"
        @keydown="trapFocus"
      >
        <div class="shell flex h-16 shrink-0 items-center justify-between border-b border-line">
          <RouterLink to="/" class="brand" aria-label="DASTI — Ir al inicio">
            <img src="/img/favicon.png" alt="" class="h-[26px] w-auto" width="24" height="26" />
            <img src="/img/logo.png" alt="DASTI" class="h-[19px] w-auto" width="50" height="19" />
          </RouterLink>
          <button ref="closeBtnRef" type="button" class="menu-btn" aria-label="Cerrar menú" @click="closeMenu(true)">
            <span class="text-[0.84rem] font-medium">Cerrar</span>
            <X :size="18" :stroke-width="1.75" aria-hidden="true" />
          </button>
        </div>

        <nav class="shell flex-1 pt-4" aria-label="Navegación móvil">
          <ul>
            <li
              v-for="(item, i) in sheetItems"
              :key="item.name"
              class="sheet-item border-b border-line"
              :style="{ '--i': i }"
            >
              <RouterLink
                :to="item.href"
                class="flex min-h-[56px] items-center justify-between gap-4 py-2 text-[1.6rem] font-semibold tracking-[-0.03em]"
                :class="isItemActive(item) ? 'text-fg' : 'text-fg-2'"
                :aria-current="currentFor(item.href)"
              >
                <span class="flex items-center gap-3">
                  <span v-if="isItemActive(item)" class="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
                  {{ item.name }}
                </span>
                <ArrowUpRight :size="18" class="text-fg-3" aria-hidden="true" />
              </RouterLink>
              <ul v-if="item.children" class="-mt-1 flex flex-col pb-3 pl-0.5">
                <li v-for="child in item.children" :key="child.href + child.name">
                  <component
                    :is="isExternal(child.href) ? 'a' : RouterLink"
                    v-if="child.href !== item.href"
                    v-bind="linkAttrs(child.href)"
                    class="flex min-h-[44px] items-center gap-2 text-[0.95rem] text-fg-2"
                    :aria-current="isExternal(child.href) ? undefined : currentFor(child.href)"
                  >
                    <span class="h-px w-3 bg-line-2" aria-hidden="true" />
                    {{ child.name }}
                    <span v-if="child.badge" class="text-[0.75rem] font-medium text-accent">{{ child.badge }}</span>
                    <span v-if="isExternal(child.href)" class="sr-only">(se abre en otra pestaña)</span>
                  </component>
                </li>
              </ul>
            </li>
          </ul>
        </nav>

        <div class="shell sheet-item shrink-0 pb-[calc(24px+env(safe-area-inset-bottom))] pt-8" :style="{ '--i': sheetItems.length }">
          <div class="mb-5 grid gap-2 min-[420px]:grid-cols-2">
            <RouterLink :to="accountHref" class="sheet-acct" :aria-current="route.path.startsWith('/cuenta') ? 'page' : undefined">
              <UserRound :size="18" class="shrink-0 text-accent" aria-hidden="true" />
              <span class="min-w-0">
                <span class="block truncate font-medium text-fg">{{ account.loggedIn ? `Hola, ${account.firstName}` : 'Mi cuenta' }}</span>
                <span class="block text-[0.8rem] text-fg-3">{{ account.loggedIn ? 'Mis pedidos y datos' : 'Inicia sesión o crea tu cuenta' }}</span>
              </span>
            </RouterLink>
            <RouterLink to="/rastreo" class="sheet-acct" :aria-current="route.path === '/rastreo' ? 'page' : undefined">
              <PackageSearch :size="18" class="shrink-0 text-coral" aria-hidden="true" />
              <span class="min-w-0">
                <span class="block font-medium text-fg">Rastrear pedido</span>
                <span class="block text-[0.8rem] text-fg-3">Con tu número y correo</span>
              </span>
            </RouterLink>
          </div>
          <div class="grid gap-2.5 min-[420px]:grid-cols-2">
            <RouterLink :to="quoterCta.href" class="btn btn-accent">
              {{ quoterCta.name }}
              <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </RouterLink>
            <a :href="whatsappUrl" target="_blank" rel="noopener noreferrer" class="btn btn-line">
              <span class="text-[#128C4A]"><WhatsAppIcon :size="16" /></span>
              WhatsApp
            </a>
          </div>
          <div class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
            <a :href="`mailto:${CONTACT_CONFIG.displayEmail}`" class="text-[0.85rem] text-fg-2 break-all">{{ CONTACT_CONFIG.displayEmail }}</a>
            <ThemeSelector variant="field" />
          </div>
        </div>
      </div>
    </Transition>
  </header>
</template>

<style scoped>
.nav-bar {
  border-bottom: 1px solid transparent;
  transition:
    transform 0.35s var(--ease-out),
    background-color 0.3s ease,
    border-color 0.3s ease;
}
.nav-bar.is-scrolled {
  background: color-mix(in srgb, var(--c-paper) 90%, transparent);
  -webkit-backdrop-filter: saturate(1.3) blur(14px);
  backdrop-filter: saturate(1.3) blur(14px);
  border-bottom-color: var(--c-line);
}
.nav-bar.is-hidden { transform: translate3d(0, -100%, 0); }

.brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  flex-shrink: 0;
  border-radius: 8px;
}
/* El logotipo es azul marino: en tema oscuro se apoya en una placa clara */
:root[data-theme='dark'] .brand {
  background: #F2F6FC;
  padding: 0 10px 0 8px;
  min-height: 38px;
}

.nav-link {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 44px;
  padding: 0 11px;
  border-radius: 8px;
  font-size: 0.875rem;
  font-weight: 500;
  letter-spacing: -0.01em;
  color: var(--c-fg-2);
  transition: color 0.2s ease;
  cursor: pointer;
}
.nav-link:hover,
.nav-link.is-open { color: var(--c-fg); }
.nav-link.is-active { color: var(--c-fg); }

/* Indicador de sección activa: hairline bajo la etiqueta */
.nav-label { position: relative; }
.nav-label::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -5px;
  height: 1.5px;
  border-radius: 2px;
  background: currentColor;
  transform: scaleX(0);
  transform-origin: right;
  transition: transform 0.35s var(--ease-out);
}
.nav-link:hover .nav-label::after { transform: scaleX(1); transform-origin: left; opacity: 0.35; }
.nav-link.is-active .nav-label::after { transform: scaleX(1); opacity: 1; background: var(--c-accent); }

.chev { color: var(--c-fg-3); transition: transform 0.25s var(--ease-out); }
.nav-link.is-open .chev { transform: rotate(180deg); }

.nav-panel {
  padding: 6px;
  border-radius: 14px;
  border: 1px solid var(--c-line-2);
  background: var(--c-surface);
  box-shadow: var(--shadow-float);
}
.nav-panel-link {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 12px 13px;
  border-radius: 9px;
  transition: background-color 0.15s ease;
}
.nav-panel-link:hover,
.nav-panel-link:focus-visible { background: var(--c-paper); }
.nav-panel-link:focus-visible { outline-offset: -2px; }

.menu-btn {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  padding: 0 12px;
  margin-right: -8px;
  border-radius: 10px;
  color: var(--c-fg);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
@media (min-width: 1024px) {
  .menu-btn-open { display: none; }
}

/* Mi cuenta: icono solo; con nombre desde 1280px */
.acct-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 44px;
  min-width: 44px;
  padding: 0 12px;
  border-radius: 12px;
  border: 1px solid var(--c-line-2);
  background: var(--c-surface);
  color: var(--c-fg);
  font-size: 0.875rem;
  font-weight: 500;
  transition: border-color 0.2s ease;
}
.acct-btn:hover { border-color: var(--c-fg-3); }
.acct-btn.is-active { border-color: var(--c-accent); }
.acct-label { display: none; max-width: 6.5rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@media (min-width: 1280px) {
  .acct-label { display: inline; }
}
.sheet-acct {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 56px;
  padding: 8px 14px;
  border-radius: 12px;
  border: 1px solid var(--c-line-2);
  background: var(--c-surface);
}
.sheet-acct[aria-current='page'] { border-color: var(--c-accent); }

/* 1024–1279px: la barra completa cabe sin desbordar */
@media (min-width: 1024px) and (max-width: 1279.98px) {
  .nav-link { padding: 0 8px; }
  .cta-orb { display: none; }
}
.burger { display: grid; gap: 5px; width: 18px; }
.burger span { display: block; height: 1.5px; background: currentColor; border-radius: 2px; }
.burger span:last-child { width: 12px; justify-self: end; }

/* Hoja móvil */
.sheet-enter-active { transition: opacity 0.25s ease; }
.sheet-leave-active { transition: opacity 0.18s ease; }
.sheet-enter-from,
.sheet-leave-to { opacity: 0; }
.sheet-enter-active .sheet-item {
  animation: sheet-in 0.5s var(--ease-out) both;
  animation-delay: calc(60ms + var(--i, 0) * 35ms);
}
@keyframes sheet-in {
  from { opacity: 0; transform: translate3d(0, 14px, 0); }
  to { opacity: 1; transform: none; }
}
</style>
