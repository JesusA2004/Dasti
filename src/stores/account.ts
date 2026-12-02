import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { storeApi, StoreApiError, type Customer } from '@/services/storeApi'

const STORAGE_KEY = 'dasti-account'

function readToken(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

/**
 * Sesión del cliente de la tienda («Mi cuenta»).
 * El token vive en localStorage ('dasti-account'); al iniciar se consulta
 * /account/me. Cualquier 401 cierra la sesión local.
 */
export const useAccountStore = defineStore('account', () => {
  const token = ref(readToken())
  const customer = ref<Customer | null>(null)
  /** El servidor puede enviar correos (verificación / recuperar contraseña) */
  const canVerify = ref(false)
  /** Ya se intentó cargar la sesión guardada */
  const ready = ref(!token.value)
  const loading = ref(false)

  const loggedIn = computed(() => !!token.value && !!customer.value)
  const firstName = computed(() => customer.value?.name.trim().split(/\s+/)[0] ?? '')

  function persist(t: string) {
    token.value = t
    try {
      if (t) localStorage.setItem(STORAGE_KEY, t)
      else localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* almacenamiento no disponible */
    }
  }

  function setSession(t: string, c: Customer) {
    persist(t)
    customer.value = c
    ready.value = true
  }

  function logout() {
    persist('')
    customer.value = null
    canVerify.value = false
    ready.value = true
  }

  /** Si el error es 401, cierra la sesión y devuelve true. */
  function handleError(e: unknown): boolean {
    if (e instanceof StoreApiError && e.status === 401) {
      logout()
      return true
    }
    return false
  }

  let pending: Promise<void> | null = null
  function init(): Promise<void> {
    if (!token.value) {
      ready.value = true
      return Promise.resolve()
    }
    if (customer.value) return Promise.resolve()
    if (pending) return pending
    loading.value = true
    pending = storeApi
      .me(token.value)
      .then((r) => {
        customer.value = r.customer
        canVerify.value = r.canVerify
      })
      .catch((e) => {
        // Sin conexión: se conserva el token para intentar más tarde
        handleError(e)
      })
      .finally(() => {
        loading.value = false
        ready.value = true
        pending = null
      })
    return pending
  }

  /** Vuelve a leer el perfil (p. ej. tras verificar el correo). */
  async function refresh() {
    if (!token.value) return
    try {
      const r = await storeApi.me(token.value)
      customer.value = r.customer
      canVerify.value = r.canVerify
    } catch (e) {
      handleError(e)
    }
  }

  // Sesión compartida entre pestañas
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      if (e.key !== STORAGE_KEY) return
      token.value = readToken()
      customer.value = null
      if (token.value) void init()
    })
  }

  return { token, customer, canVerify, ready, loading, loggedIn, firstName, init, refresh, setSession, logout, handleError }
})
