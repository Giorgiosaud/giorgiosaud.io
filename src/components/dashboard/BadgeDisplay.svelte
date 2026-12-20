<script lang="ts">
import '@be-partner-labs/ds/components/skeleton'
import { userStore } from '@lib/stores/auth'
import type { User } from 'better-auth/types'
import { onMount } from 'svelte'

interface Props {
  lang?: 'en' | 'es'
}

interface Badge {
  id: string
  name: string
  description: string
  icon: string
  color: string
  earnedAt: string
}

const translations = {
  en: {
    noBadges: 'No badges earned yet.',
    earnedOn: 'Earned on',
  },
  es: {
    noBadges: 'Aún no has ganado insignias.',
    earnedOn: 'Obtenida el',
  },
}

let { lang = 'en' }: Props = $props()

let user = $state<User | null>(null)
let badges = $state<Badge[]>([])
let isLoading = $state(true)

const t = $derived(translations[lang])

function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  return new Intl.DateTimeFormat(lang, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date)
}

onMount(() => {
  const unsub = userStore.subscribe(v => (user = v))

  // TODO: Fetch user badges from API when endpoint is available
  // For now, just mark as loaded
  isLoading = false

  return () => unsub()
})
</script>

<div class="badges-container">
  {#if isLoading}
    <div class="loading" aria-busy="true">
      <div class="bp-skeleton skeleton-badge"></div>
      <div class="bp-skeleton skeleton-badge"></div>
      <div class="bp-skeleton skeleton-badge"></div>
    </div>
  {:else if badges.length === 0}
    <p class="no-badges">{t.noBadges}</p>
  {:else}
    <ul class="badge-list">
      {#each badges as badge (badge.id)}
        <li class="badge-item">
          <span class="badge-mark" aria-hidden="true"></span>
          <div class="badge-info">
            <span class="badge-name">{badge.name}</span>
            <span class="badge-description">{badge.description}</span>
            <span class="badge-earned"
              >{t.earnedOn} {formatDate(badge.earnedAt)}</span
            >
          </div>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .badges-container {
    min-height: 100px;
  }

  .no-badges {
    margin: 0;
    padding-block: var(--bp-space-4);
    border-block: 1px solid var(--bp-color-border);
    color: var(--bp-color-text-muted);
  }

  /* Badge rows separated by hairlines; the mark is a square outline */
  .badge-list {
    list-style: none;
    margin: 0;
    padding: 0;
    border-top: 1px solid var(--bp-color-border);
  }

  .badge-item {
    display: flex;
    align-items: center;
    gap: var(--bp-space-4);
    padding-block: var(--bp-space-4);
    border-bottom: 1px solid var(--bp-color-border);
  }

  .badge-mark {
    width: 40px;
    height: 40px;
    flex: none;
    border: 1px solid var(--site-color-border-strong);
  }

  .badge-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .badge-name {
    font-weight: var(--bp-font-weight-semibold);
  }

  .badge-description {
    font-size: 0.875rem;
    color: var(--bp-color-text-muted);
  }

  .badge-earned {
    font-family: var(--bp-font-mono);
    font-size: 0.8125rem;
    color: var(--bp-color-text-muted);
  }

  .loading {
    display: flex;
    flex-direction: column;
    gap: var(--bp-space-2);
  }

  .skeleton-badge {
    width: 100%;
    height: 72px;
  }
</style>
