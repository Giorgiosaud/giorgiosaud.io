<script lang="ts">
import '@be-partner-labs/ds/components/badge'
import '@be-partner-labs/ds/components/skeleton'
import { isLoadingStore, userStore } from '@lib/stores/auth'
import type { User } from 'better-auth/types'
import { onMount } from 'svelte'

interface Props {
  lang?: 'en' | 'es'
  compact?: boolean
}

const translations = {
  en: {
    title: 'Account status',
    role: 'Role',
    memberSince: 'Member since',
    viewProfile: 'View public profile',
    noProfile: 'Set up your username to enable your public profile.',
    admin: 'Admin',
    user: 'User',
  },
  es: {
    title: 'Estado de la cuenta',
    role: 'Rol',
    memberSince: 'Miembro desde',
    viewProfile: 'Ver perfil público',
    noProfile: 'Configura tu nombre de usuario para activar tu perfil público.',
    admin: 'Admin',
    user: 'Usuario',
  },
}

let { lang = 'en', compact = false }: Props = $props()

let user = $state<User | null>(null)
let isLoading = $state(true)
let profileData = $state<{
  username?: string | null
  displayUsername?: string | null
  createdAt?: string
} | null>(null)

const t = $derived(translations[lang])
const isAdmin = $derived(
  (
    user as unknown as {
      role?: string
    }
  )?.role === 'admin',
)

onMount(() => {
  const unsubUser = userStore.subscribe(v => (user = v))
  const unsubLoading = isLoadingStore.subscribe(v => (isLoading = v))

  // Username and signup date come from the profile endpoint
  fetch('/api/dashboard/profile.json')
    .then(res => res.json())
    .then(
      (data: {
        user?: {
          username?: string | null
          displayUsername?: string | null
          createdAt?: string
        }
      }) => {
        if (data.user) profileData = data.user
      },
    )
    .catch(err => console.error('Failed to load profile:', err))

  return () => {
    unsubUser()
    unsubLoading()
  }
})

// Format date for display
function formatDate(dateStr?: string): string {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return new Intl.DateTimeFormat(lang, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date)
}
</script>

{#if isLoading}
  <div class="status-card loading" aria-busy="true">
    <div class="bp-skeleton bp-skeleton--heading"></div>
    <div class="bp-skeleton bp-skeleton--text skeleton-text"></div>
    <div class="bp-skeleton bp-skeleton--text skeleton-text"></div>
  </div>
{:else if user}
  <section class="status-card" class:compact>
    {#if !compact}
      <h2>{t.title}</h2>
    {/if}

    <div class="status-grid">
      <div class="status-item">
        <span class="label">{t.role}</span>
        <span
          class="bp-badge role-badge"
          class:bp-badge--primary={isAdmin}
          class:bp-badge--neutral={!isAdmin}>{isAdmin ? t.admin : t.user}</span
        >
      </div>

      <div class="status-item">
        <span class="label">{t.memberSince}</span>
        <span class="value"
          >{formatDate(profileData?.createdAt || String(user.createdAt))}</span
        >
      </div>
    </div>

    <!-- Compact view sits under the dashboard header, which already links the profile -->
    {#if profileData?.username && !compact}
      <a
        href={`${lang === 'es' ? '/es' : ''}/@${profileData.displayUsername || profileData.username}`}
        class="profile-link"
      >
        {t.viewProfile}
      </a>
    {:else if !compact}
      <p class="no-profile">{t.noProfile}</p>
    {/if}
  </section>
{/if}

<style>
  .status-card {
    display: flex;
    flex-direction: column;
    gap: var(--bp-space-4);
    max-width: 42.5rem;
  }

  .status-card h2 {
    font-size: 2rem;
    line-height: 1.1;
    margin: 0;
  }

  /* Label / value rows separated by hairlines */
  .status-grid {
    display: grid;
    margin: 0;
    border-top: 1px solid var(--bp-color-border);
  }

  .status-item {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--bp-space-2) var(--bp-space-4);
    padding-block: var(--bp-space-3);
    border-bottom: 1px solid var(--bp-color-border);
  }

  .label {
    font-family: var(--bp-font-mono);
    font-size: 0.8125rem;
    color: var(--bp-color-text-muted);
  }

  .value {
    font-weight: var(--bp-font-weight-medium);
  }

  .role-badge {
    width: fit-content;
  }

  .profile-link {
    align-self: flex-start;
    min-height: 44px;
    display: inline-flex;
    align-items: center;
    color: var(--site-color-accent);
    text-decoration: none;
    font-weight: var(--bp-font-weight-medium);
  }

  .profile-link:hover {
    text-decoration: underline;
    text-underline-offset: 4px;
  }

  .profile-link:focus-visible {
    outline: none;
    box-shadow: var(--bp-focus-ring);
  }

  .no-profile {
    margin: 0;
    font-size: 0.875rem;
    color: var(--bp-color-text-muted);
  }

  .loading {
    min-height: 120px;
  }

  .skeleton-text {
    width: 70%;
  }
</style>
