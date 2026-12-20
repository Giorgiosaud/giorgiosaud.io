<script lang="ts">
import '@be-partner-labs/ds/components/button'
import {
  getPermissionState,
  isPushSupported,
  isSubscribed,
  subscribeToPush,
  unsubscribeFromPush,
} from '@lib/push-client'
import { onMount } from 'svelte'

interface Props {
  lang?: 'en' | 'es'
}

const translations = {
  en: {
    enable: 'Enable notifications',
    disable: 'Disable notifications',
    notSupported: 'Not supported',
    denied: 'Blocked',
    enabling: 'Enabling…',
    disabling: 'Disabling…',
    tooltip: 'Get notified when someone replies to your comments',
    deniedTooltip: 'Notifications blocked. Enable in browser settings.',
  },
  es: {
    enable: 'Activar notificaciones',
    disable: 'Desactivar notificaciones',
    notSupported: 'No soportado',
    denied: 'Bloqueadas',
    enabling: 'Activando…',
    disabling: 'Desactivando…',
    tooltip: 'Recibe notificaciones cuando alguien responda a tus comentarios',
    deniedTooltip:
      'Notificaciones bloqueadas. Actívalas en la configuración del navegador.',
  },
}

let { lang = 'en' }: Props = $props()

let supported = $state(false)
let permission = $state<NotificationPermission | 'unsupported'>('default')
let subscribed = $state(false)
let loading = $state(true)
let actionLoading = $state(false)

const t = $derived(translations[lang])

onMount(async () => {
  supported = isPushSupported()
  if (supported) {
    permission = getPermissionState()
    subscribed = await isSubscribed()
  }
  loading = false
})

async function handleToggle() {
  if (!supported || actionLoading) return

  actionLoading = true
  try {
    if (subscribed) {
      const success = await unsubscribeFromPush()
      if (success) subscribed = false
    } else {
      const success = await subscribeToPush()
      if (success) {
        subscribed = true
        permission = getPermissionState()
      } else {
        permission = getPermissionState()
      }
    }
  } finally {
    actionLoading = false
  }
}
</script>

{#if loading}
  <div class="notification-toggle loading" aria-hidden="true">
    <svg class="icon" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
  </div>
{:else if !supported}
  <div class="notification-toggle disabled" title={t.notSupported}>
    <svg class="icon" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.7 3A6 6 0 0 1 18 8a21.3 21.3 0 0 0 .6 5" /><path d="M17 17H3s3-2 3-9a4.67 4.67 0 0 1 .3-1.7" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /><line x1="1" y1="1" x2="23" y2="23" /></svg>
    <span class="label">{t.notSupported}</span>
  </div>
{:else if permission === 'denied'}
  <div class="notification-toggle disabled" title={t.deniedTooltip}>
    <svg class="icon" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.7 3A6 6 0 0 1 18 8a21.3 21.3 0 0 0 .6 5" /><path d="M17 17H3s3-2 3-9a4.67 4.67 0 0 1 .3-1.7" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /><line x1="1" y1="1" x2="23" y2="23" /></svg>
    <span class="label">{t.denied}</span>
  </div>
{:else}
  <button
    type="button"
    class="bp-btn bp-btn--sm bp-btn--secondary notification-button"
    data-subscribed={subscribed ? 'true' : undefined}
    aria-busy={actionLoading ? 'true' : undefined}
    onclick={handleToggle}
    disabled={actionLoading}
    title={t.tooltip}
  >
    {#if subscribed}
      <svg class="icon" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
    {:else}
      <svg class="icon" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.7 3A6 6 0 0 1 18 8a21.3 21.3 0 0 0 .6 5" /><path d="M17 17H3s3-2 3-9a4.67 4.67 0 0 1 .3-1.7" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /><line x1="1" y1="1" x2="23" y2="23" /></svg>
    {/if}
    <span class="label">
      {#if actionLoading}
        {subscribed ? t.disabling : t.enabling}
      {:else}
        {subscribed ? t.disable : t.enable}
      {/if}
    </span>
  </button>
{/if}

<style>
  /* Status chip shown while loading / when push is unavailable (not a control) */
  .notification-toggle {
    display: inline-flex;
    align-items: center;
    gap: var(--bp-space-2);
    min-height: 44px;
    padding: 0 var(--bp-space-3);
    border: 1px solid var(--bp-color-border);
    border-radius: var(--bp-radius-md);
    color: var(--bp-color-text-muted);
    font-size: 0.875rem;
  }

  .notification-toggle.disabled {
    cursor: not-allowed;
  }

  .notification-toggle.loading {
    opacity: 0.5;
  }

  /* 44px touch target for the small DS button (Level 2 token) */
  .notification-button {
    --btn-padding: calc((44px - 1em) / 2) var(--bp-space-4);
  }

  /* Subscribed: accent outline through the button's public tokens */
  .notification-button[data-subscribed='true'] {
    --btn-background: var(--bp-primary-subtle);
    --btn-border: 1px solid var(--site-color-accent);
  }

  .notification-button[aria-busy='true'] {
    cursor: wait;
  }

  .icon {
    flex: none;
  }
</style>
