<script lang="ts">
import { onMount } from 'svelte'

let isOffline = $state(false)
let showBar = $state(false)
let dismissed = $state(false)
// Pages the service worker saved while online (0 until counted)
let saved = $state(0)
// Global component without a lang prop: read the page language on mount
let es = $state(false)

const offlineHref = $derived(es ? '/es/offline' : '/offline')

async function countSaved() {
  if (!('caches' in window)) return 0
  const name = (await caches.keys()).find(n => n.startsWith('pages-'))
  if (!name) return 0
  const keys = await (await caches.open(name)).keys()
  // Same pages /offline lists: this language, no offline page, no short-link redirects
  return keys
    .map(k => new URL(k.url).pathname)
    .filter(
      p =>
        es === (p === '/es' || p.startsWith('/es/')) &&
        !/\/offline$/.test(p) &&
        !/^\/(notebook|es\/cuaderno)\/[b-df-hj-np-tv-z]{6}$/.test(p),
    ).length
}

onMount(() => {
  es = document.documentElement.lang === 'es'
  let hideTimer: ReturnType<typeof setTimeout> | undefined

  const goOffline = async () => {
    isOffline = true
    dismissed = false
    showBar = true
    saved = await countSaved().catch(() => 0)
  }

  const goOnline = () => {
    isOffline = false
    if (!showBar) return
    dismissed = false
    clearTimeout(hideTimer)
    // "Back online" stays briefly, then the strip folds away
    hideTimer = setTimeout(() => {
      showBar = false
    }, 3000)
  }

  window.addEventListener('online', goOnline)
  window.addEventListener('offline', goOffline)
  if (!navigator.onLine) goOffline()

  return () => {
    clearTimeout(hideTimer)
    window.removeEventListener('online', goOnline)
    window.removeEventListener('offline', goOffline)
  }
})
</script>

{#if showBar && !dismissed}
  <div class="offline-bar" data-state={isOffline ? 'offline' : 'online'} role="status" aria-live="polite">
    <div class="inner">
      <span class="label"><span class="dot" aria-hidden="true"></span>{isOffline ? (es ? 'Sin conexión' : 'Offline') : (es ? 'En línea' : 'Online')}</span>
      {#if isOffline}
        <span class="text">
          {#if saved > 0}
            {es
              ? `Puedes seguir leyendo ${saved === 1 ? 'la página que guardaste' : `las ${saved} páginas que guardaste`}.`
              : `You can keep reading ${saved === 1 ? 'the page you saved' : `the ${saved} pages you saved`}.`}
            <a href={offlineHref}>{es ? 'Ver guardadas' : 'See saved pages'}</a>
          {:else}
            {es
              ? 'Lo que leas con conexión queda guardado para leerlo sin ella.'
              : 'What you read while online is saved so you can read it without a connection.'}
          {/if}
        </span>
        <button type="button" class="close" onclick={() => (dismissed = true)} aria-label={es ? 'Cerrar aviso' : 'Dismiss'}>×</button>
      {:else}
        <span class="text">{es ? 'Volviste. Todo se actualiza otra vez.' : "You're back. Everything updates again."}</span>
      {/if}
    </div>
  </div>
{/if}

<style>
  /* Midnight & Brass: a thin strip with a 1px rule, left aligned, no shadow */
  .offline-bar {
    --_accent: var(--site-color-accent, var(--bp-color-warning));
    position: fixed;
    inset: 0 0 auto;
    z-index: 9999;
    background: var(--site-color-ground-dark, var(--bp-color-bg-elevated));
    color: var(--site-color-on-dark, var(--bp-color-text));
    border-bottom: 1px solid var(--site-color-main, var(--_accent));
    font-size: var(--bp-text-sm);
    animation: fold-down var(--bp-duration-slow, 300ms) var(--bp-ease, ease-out);
  }

  .offline-bar[data-state='online'] {
    --_accent: var(--bp-color-success);
    border-bottom-color: var(--bp-color-success);
  }

  .inner {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: var(--bp-space-1) var(--bp-space-3);
    max-width: 72rem;
    margin-inline: auto;
    padding: var(--bp-space-2) var(--bp-space-4);
  }

  .label {
    display: inline-flex;
    align-items: center;
    gap: var(--bp-space-2);
    font-family: 'IBM Plex Mono', ui-monospace, monospace;
    font-size: 0.75rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--site-color-main, var(--_accent));
  }

  .offline-bar[data-state='online'] .label {
    color: var(--bp-color-success);
  }

  .dot {
    inline-size: 0.5rem;
    block-size: 0.5rem;
    border-radius: 50%;
    background: currentColor;
    animation: breathe 2.4s ease-in-out infinite;
  }

  .text {
    flex: 1 1 18rem;
    color: var(--site-color-on-dark-muted, inherit);
  }

  .text a {
    margin-inline-start: var(--bp-space-2);
    color: var(--site-color-main, var(--_accent));
    text-decoration: underline;
    text-underline-offset: 0.2em;
    white-space: nowrap;
  }

  .close {
    margin-inline-start: auto;
    padding: 0 var(--bp-space-1);
    border: 0;
    background: none;
    color: inherit;
    font-size: 1.125rem;
    line-height: 1;
    cursor: pointer;
  }

  .close:focus-visible,
  .text a:focus-visible {
    outline: 1px solid var(--site-color-main, currentColor);
    outline-offset: 2px;
  }

  @keyframes fold-down {
    from {
      transform: translateY(-100%);
    }
  }

  @keyframes breathe {
    50% {
      opacity: 0.35;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .offline-bar,
    .dot {
      animation: none;
    }
  }
</style>
