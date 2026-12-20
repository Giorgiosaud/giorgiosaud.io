<script lang="ts">
import '@be-partner-labs/ds/components/input'
import '@be-partner-labs/ds/components/button'
import '@be-partner-labs/ds/components/alert'
import '@be-partner-labs/ds/components/skeleton'
import { passkey } from '@lib/auth-client'
import { onMount } from 'svelte'

interface Props {
  lang?: 'en' | 'es'
}

interface PasskeyItem {
  id: string
  name: string | null
  deviceType: string
  backedUp: boolean
  createdAt: string | null
}

const translations = {
  en: {
    title: 'Passkeys',
    description: 'Manage your passkeys for secure, passwordless login.',
    add: 'Add passkey',
    adding: 'Adding…',
    namePrompt: 'Enter a name for this passkey',
    namePlaceholder: 'e.g., MacBook Touch ID',
    noPasskeys: 'No passkeys registered yet.',
    delete: 'Delete',
    deleting: 'Deleting…',
    confirmDelete: 'Are you sure you want to delete this passkey?',
    deviceType: 'Device type',
    backedUp: 'Backed up',
    createdAt: 'Added',
    error: 'Failed to manage passkey',
    yes: 'Yes',
    no: 'No',
    cancel: 'Cancel',
  },
  es: {
    title: 'Llaves de acceso',
    description:
      'Administra tus llaves de acceso para iniciar sesión de forma segura y sin contraseña.',
    add: 'Agregar llave',
    adding: 'Agregando…',
    namePrompt: 'Ingresa un nombre para esta llave de acceso',
    namePlaceholder: 'ej., MacBook Touch ID',
    noPasskeys: 'No hay llaves de acceso registradas.',
    delete: 'Eliminar',
    deleting: 'Eliminando…',
    confirmDelete: '¿Seguro que quieres eliminar esta llave de acceso?',
    deviceType: 'Tipo de dispositivo',
    backedUp: 'Respaldada',
    createdAt: 'Agregada',
    error: 'Error al administrar la llave de acceso',
    yes: 'Sí',
    no: 'No',
    cancel: 'Cancelar',
  },
}

let { lang = 'en' }: Props = $props()

let passkeys = $state<PasskeyItem[]>([])
let isLoading = $state(true)
let isAdding = $state(false)
let deletingId = $state<string | null>(null)
let error = $state<string | null>(null)
let showNamePrompt = $state(false)
let newPasskeyName = $state('')

const t = $derived(translations[lang])

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return new Intl.DateTimeFormat(lang, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date)
}

async function loadPasskeys() {
  try {
    const res = await fetch('/api/dashboard/passkeys/index.json')
    const data = await res.json()
    if (data.passkeys) {
      passkeys = data.passkeys
    }
  } catch (err) {
    console.error('Failed to load passkeys:', err)
    error = t.error
  } finally {
    isLoading = false
  }
}

onMount(() => {
  loadPasskeys()
})

function handleAddClick() {
  showNamePrompt = true
  newPasskeyName = ''
  error = null
}

async function handleAddPasskey() {
  if (!newPasskeyName.trim()) {
    error = t.namePrompt
    return
  }

  isAdding = true
  error = null
  showNamePrompt = false

  try {
    const result = await passkey.addPasskey({
      name: newPasskeyName.trim(),
    })

    if (result?.error) {
      throw new Error(result.error.message || t.error)
    }

    // Reload passkeys list
    await loadPasskeys()
    newPasskeyName = ''
  } catch (err) {
    error = err instanceof Error ? err.message : t.error
  } finally {
    isAdding = false
  }
}

async function handleDelete(id: string) {
  if (!confirm(t.confirmDelete)) return

  deletingId = id
  error = null

  try {
    const res = await fetch(`/api/dashboard/passkeys/${id}.json`, {
      method: 'DELETE',
    })

    if (!res.ok) {
      const data = await res.json()
      throw new Error(data.error || t.error)
    }

    passkeys = passkeys.filter(p => p.id !== id)
  } catch (err) {
    error = err instanceof Error ? err.message : t.error
  } finally {
    deletingId = null
  }
}
</script>

<section class="passkey-manager">
  <div class="header">
    <div>
      <h2>{t.title}</h2>
      <p class="description">{t.description}</p>
    </div>
    <button
      type="button"
      class="bp-btn bp-btn--sm"
      onclick={handleAddClick}
      disabled={isAdding}
    >
      {isAdding ? t.adding : t.add}
    </button>
  </div>

  {#if showNamePrompt}
    <div class="bp-field name-prompt">
      <label class="bp-field__label" for="passkey-name">{t.namePrompt}</label>
      <input
        class="bp-input"
        id="passkey-name"
        type="text"
        bind:value={newPasskeyName}
        placeholder={t.namePlaceholder}
        autofocus
        onkeydown={(e) => e.key === "Enter" && handleAddPasskey()}
      />
      <div class="prompt-actions">
        <button type="button" class="bp-btn bp-btn--sm" onclick={handleAddPasskey} disabled={isAdding}>
          {t.add}
        </button>
        <button
          type="button"
          class="bp-btn bp-btn--sm bp-btn--secondary"
          onclick={() => (showNamePrompt = false)}
        >
          {t.cancel}
        </button>
      </div>
    </div>
  {/if}

  {#if error}
    <div class="bp-alert bp-alert--error" role="alert">
      <div class="bp-alert__content">
        <p class="bp-alert__title">{error}</p>
      </div>
    </div>
  {/if}

  {#if isLoading}
    <div class="loading" aria-busy="true">
      <div class="bp-skeleton skeleton-item"></div>
      <div class="bp-skeleton skeleton-item"></div>
    </div>
  {:else if passkeys.length === 0}
    <p class="no-passkeys">{t.noPasskeys}</p>
  {:else}
    <ul class="passkey-list">
      {#each passkeys as pk (pk.id)}
        <li class="passkey-item">
          <div class="passkey-info">
            <span class="passkey-name">{pk.name || "Passkey"}</span>
            <div class="passkey-details">
              <span class="detail">
                <span class="detail-label">{t.deviceType}:</span>
                {pk.deviceType}
              </span>
              <span class="detail">
                <span class="detail-label">{t.backedUp}:</span>
                {pk.backedUp ? t.yes : t.no}
              </span>
              <span class="detail">
                <span class="detail-label">{t.createdAt}:</span>
                {formatDate(pk.createdAt)}
              </span>
            </div>
          </div>
          <button
            type="button"
            class="bp-btn bp-btn--sm bp-btn--secondary delete-button"
            onclick={() => handleDelete(pk.id)}
            disabled={deletingId === pk.id}
          >
            {deletingId === pk.id ? t.deleting : t.delete}
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .passkey-manager {
    --input-border: 1px solid var(--site-color-border-strong);
    /* 44px touch targets for the small DS buttons (Level 2 token, inherited) */
    --btn-padding: calc((44px - 1em) / 2) var(--bp-space-4);

    max-width: 42.5rem;
    display: flex;
    flex-direction: column;
    gap: var(--bp-space-6);
  }

  .header {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-start;
    gap: var(--bp-space-4);
  }

  .header h2 {
    font-size: 2rem;
    line-height: 1.1;
    margin: 0;
  }

  .description {
    font-size: 0.9375rem;
    color: var(--bp-color-text-muted);
    margin: var(--bp-space-2) 0 0;
  }

  .name-prompt {
    padding-block: var(--bp-space-4);
    border-block: 1px solid var(--bp-color-border);
  }

  .prompt-actions {
    display: flex;
    gap: var(--bp-space-2);
  }

  .no-passkeys {
    margin: 0;
    padding-block: var(--bp-space-4);
    border-block: 1px solid var(--bp-color-border);
    color: var(--bp-color-text-muted);
  }

  /* Passkey rows separated by hairlines */
  .passkey-list {
    list-style: none;
    margin: 0;
    padding: 0;
    border-top: 1px solid var(--bp-color-border);
  }

  .passkey-item {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: var(--bp-space-4);
    padding-block: var(--bp-space-4);
    border-bottom: 1px solid var(--bp-color-border);
  }

  .passkey-info {
    flex: 1;
    min-width: 0;
  }

  .passkey-name {
    font-weight: var(--bp-font-weight-semibold);
    display: block;
    margin-bottom: var(--bp-space-1);
  }

  .passkey-details {
    display: flex;
    flex-wrap: wrap;
    gap: var(--bp-space-1) var(--bp-space-4);
    font-family: var(--bp-font-mono);
    font-size: 0.8125rem;
    color: var(--bp-color-text-muted);
  }

  /* Outline danger: secondary button recolored through its public tokens */
  .delete-button {
    --btn-background: transparent;
    --btn-color: var(--bp-color-error);
    --btn-border: 1px solid var(--bp-color-error);
  }

  .delete-button:hover {
    --btn-background: color-mix(in srgb, var(--bp-color-error) 10%, transparent);
  }

  .loading {
    padding-block: var(--bp-space-4);
  }

  .skeleton-item {
    height: 72px;
    margin-bottom: var(--bp-space-2);
  }
</style>
