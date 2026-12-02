<script setup lang="ts">
import { computed, ref } from 'vue'
import AdminSwitch from '@/components/store/admin/AdminSwitch.vue'
import AdminNumber from '@/components/store/admin/AdminNumber.vue'
import { money, type AdminStoreConfig } from '@/services/storeApi'
import { effectivePercent, simulateFee } from '@/utils/storePricing'

const props = defineProps<{ config: AdminStoreConfig; mpConfigured: boolean; webhookSigned: boolean }>()
const mp = computed(() => props.config.payments.mercadoPago)

const amount = ref(1000)
const sim = computed(() => simulateFee(Number(amount.value) || 0, mp.value))
const valid = computed(() => (mp.value.percent / 100) * (1 + mp.value.ivaPct / 100) < 0.5)
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-12">
    <div class="space-y-6 lg:col-span-7">
      <!-- Estado de la conexión -->
      <section class="panel p-5 sm:p-6" aria-labelledby="adm-mp-status">
        <h2 id="adm-mp-status" class="font-semibold text-fg">Conexión con Mercado Pago</h2>
        <ul class="mt-4 space-y-3 text-sm">
          <li class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-fg-2">Clave de acceso (Access Token)</span>
            <span class="chip !py-0.5" :class="mpConfigured ? '!border-accent/40 !text-accent' : ''">
              {{ mpConfigured ? 'Configurada en el servidor' : 'Falta configurarla' }}
            </span>
          </li>
          <li class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-fg-2">Clave secreta de notificaciones</span>
            <span class="chip !py-0.5" :class="webhookSigned ? '!border-accent/40 !text-accent' : ''">
              {{ webhookSigned ? 'Configurada en el servidor' : 'Sin configurar (recomendada)' }}
            </span>
          </li>
        </ul>
        <p v-if="!mpConfigured" class="mt-4 rounded-[10px] bg-paper-2 p-3 text-xs leading-relaxed text-fg-2">
          Mientras falte la clave de acceso, la tienda muestra los precios y ofrece enviar el pedido por WhatsApp en lugar
          de cobrar con tarjeta. Se agrega como <span class="mono">MP_ACCESS_TOKEN</span> en <span class="mono">server/.env</span>
          (panel de desarrolladores de Mercado Pago, credenciales de producción).
        </p>
      </section>

      <section class="panel p-5 sm:p-6" aria-labelledby="adm-mp-rules">
        <h2 id="adm-mp-rules" class="font-semibold text-fg">Cobro con tarjeta</h2>
        <div class="mt-4 space-y-4">
          <AdminSwitch
            id="adm-mp-enabled"
            v-model="mp.enabled"
            label="Aceptar pagos con tarjeta en línea"
            description="Apagado: el cliente arma su pedido y lo envía por WhatsApp."
          />
        </div>

        <div class="mt-6 grid gap-5 sm:grid-cols-3">
          <AdminNumber id="adm-mp-pct" v-model="mp.percent" label="Comisión" suffix="%" :min="0" :max="30" step="0.01" />
          <AdminNumber id="adm-mp-fixed" v-model="mp.fixed" label="Cargo fijo por pago" prefix="$" :min="0" :max="100" step="0.01" />
          <AdminNumber id="adm-mp-iva" v-model="mp.ivaPct" label="IVA sobre comisión" suffix="%" :min="0" :max="30" step="1" />
        </div>
        <p class="mt-3 text-xs leading-relaxed text-fg-3">
          Los precios de la tienda ya incluyen IVA y la comisión: el cliente nunca ve un cargo adicional. Estos valores
          sólo sirven para estimar cuánto recibe DASTI. Usa las tarifas vigentes de tu cuenta de negocio en Mercado Pago para cobros con acreditación inmediata. Con estos valores la comisión real es
          de <span class="tabular font-medium text-fg-2">{{ effectivePercent(mp) }}% + {{ money(mp.fixed * (1 + mp.ivaPct / 100)) }}</span> por pago.
        </p>
        <p v-if="!valid" class="mt-2 text-sm text-fg" role="alert">La comisión con IVA no puede ser del 50% o más.</p>

        <div class="mt-6 grid gap-5 sm:grid-cols-2">
          <AdminNumber
            id="adm-mp-inst"
            v-model="mp.maxInstallments"
            label="Meses máximos"
            :min="1"
            :max="24"
            step="1"
            hint="1 = sólo pago en una exhibición. Los meses sin intereses tienen un costo extra en Mercado Pago."
          />
          <div>
            <label for="adm-mp-desc" class="field-label">Nombre en el estado de cuenta</label>
            <input id="adm-mp-desc" v-model="mp.statementDescriptor" class="field" maxlength="22" aria-describedby="adm-mp-desc-hint" />
            <p id="adm-mp-desc-hint" class="mt-1.5 text-xs text-fg-3">Máximo 22 caracteres.</p>
          </div>
        </div>
      </section>
    </div>

    <!-- Simulador -->
    <section class="lg:col-span-5" aria-labelledby="adm-sim">
      <div class="panel p-5 sm:p-6 lg:sticky lg:top-28">
        <h2 id="adm-sim" class="font-semibold text-fg">Simulador</h2>
        <p class="mt-1 text-sm text-fg-3">Escribe el importe de una venta (productos + envío) para ver cuánto recibes.</p>
        <div class="mt-4">
          <AdminNumber id="adm-sim-amount" v-model="amount" label="Importe de la venta" prefix="$" :min="0" step="1" />
        </div>
        <p class="mt-5 text-[0.95rem] leading-relaxed text-fg" aria-live="polite">
          Si vendes en <strong class="tabular">{{ money(sim.amount) }}</strong>, Mercado Pago retiene
          <strong class="tabular">~{{ money(sim.mpFee) }}</strong> y recibes
          <strong class="tabular text-accent">~{{ money(sim.dastiReceives) }}</strong>.
        </p>
        <dl class="mt-4 text-sm">
          <div class="flex justify-between gap-4 py-2">
            <dt class="text-fg-2">El cliente paga</dt>
            <dd class="tabular text-fg">{{ money(sim.amount) }}</dd>
          </div>
          <div class="flex justify-between gap-4 py-2">
            <dt class="text-fg-2">Mercado Pago retiene</dt>
            <dd class="tabular text-fg">− {{ money(sim.mpFee) }}</dd>
          </div>
          <div class="flex justify-between gap-4 border-t border-line-2 py-3">
            <dt class="font-semibold text-fg">DASTI recibe</dt>
            <dd class="tabular text-lg font-semibold text-accent">{{ money(sim.dastiReceives) }}</dd>
          </div>
        </dl>
        <p class="mt-2 rounded-[10px] bg-paper-2 p-3 text-xs leading-relaxed text-fg-2">
          Cifras estimadas; Mercado Pago puede redondear centavos.
        </p>
      </div>
    </section>
  </div>
</template>
