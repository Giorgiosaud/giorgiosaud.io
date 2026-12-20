<script lang="ts">
import '@be-partner-labs/ds/components/badge'
import '@be-partner-labs/ds/components/alert'
import '@be-partner-labs/ds/components/skeleton'
import { onMount } from 'svelte'

interface Props {
  lang?: 'en' | 'es'
}

interface CommentItem {
  id: string
  content: string
  noteSelfHealing: string
  isApproved: boolean
  isEdited: boolean
  createdAt: string
  deletedAt: string | null
  note: {
    title: string
    url: string
  } | null
}

const translations = {
  en: {
    title: 'My comments',
    description: "View all comments you've posted on notes.",
    noComments: "You haven't made any comments yet.",
    viewNote: 'View note',
    pending: 'Pending',
    approved: 'Approved',
    deleted: 'Deleted',
    edited: 'edited',
  },
  es: {
    title: 'Mis comentarios',
    description: 'Revisa todos los comentarios que has publicado en las notas.',
    noComments: 'Aún no has comentado ninguna nota.',
    viewNote: 'Ver nota',
    pending: 'Pendiente',
    approved: 'Aprobado',
    deleted: 'Eliminado',
    edited: 'editado',
  },
}

let { lang = 'en' }: Props = $props()

let comments = $state<CommentItem[]>([])
let isLoading = $state(true)
let error = $state<string | null>(null)

const t = $derived(translations[lang])

function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  return new Intl.DateTimeFormat(lang, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

function truncateContent(content: string, maxLength: number = 150): string {
  if (content.length <= maxLength) return content
  return `${content.substring(0, maxLength).trim()}...`
}

onMount(() => {
  async function getComments() {
    try {
      const res = await fetch('/api/dashboard/comments.json')
      const data = await res.json()
      if (data.comments) {
        comments = data.comments
      }
    } catch (err) {
      console.error('Failed to load comments:', err)
      error = 'Failed to load comments'
    } finally {
      isLoading = false
    }
  }
  getComments()
})
</script>

<section class="comments-container">
  <div class="header">
    <h2>{t.title}</h2>
    <p class="description">{t.description}</p>
  </div>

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
      <div class="bp-skeleton skeleton-item"></div>
    </div>
  {:else if comments.length === 0}
    <p class="no-comments">{t.noComments}</p>
  {:else}
    <ul class="comment-list">
      {#each comments as comment (comment.id)}
        <li class="comment-item" data-deleted={comment.deletedAt !== null ? 'true' : undefined}>
          <div class="comment-meta">
            <time class="comment-date" datetime={comment.createdAt}>{formatDate(comment.createdAt)}</time>
            {#if comment.isEdited}
              <span class="edited-badge">({t.edited})</span>
            {/if}
            <span
              class="bp-badge status-badge"
              class:bp-badge--error={comment.deletedAt !== null}
              class:bp-badge--success={comment.deletedAt === null && comment.isApproved}
              class:bp-badge--warning={comment.deletedAt === null && !comment.isApproved}
            >
              {#if comment.deletedAt}
                {t.deleted}
              {:else if comment.isApproved}
                {t.approved}
              {:else}
                {t.pending}
              {/if}
            </span>
          </div>

          <p class="comment-content">{truncateContent(comment.content)}</p>

          {#if comment.note}
            <a href={comment.note.url} class="note-link">
              <span class="note-title">{comment.note.title}</span>
              <span class="view-note">{t.viewNote} <span aria-hidden="true">→</span></span>
            </a>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .comments-container {
    max-width: 42.5rem;
    display: flex;
    flex-direction: column;
    gap: var(--bp-space-6);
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

  .no-comments {
    margin: 0;
    padding-block: var(--bp-space-4);
    border-block: 1px solid var(--bp-color-border);
    color: var(--bp-color-text-muted);
  }

  /* Comment rows separated by hairlines */
  .comment-list {
    list-style: none;
    margin: 0;
    padding: 0;
    border-top: 1px solid var(--bp-color-border);
  }

  .comment-item {
    display: flex;
    flex-direction: column;
    gap: var(--bp-space-2);
    padding-block: var(--bp-space-5);
    border-bottom: 1px solid var(--bp-color-border);
  }

  .comment-item[data-deleted='true'] .comment-content {
    color: var(--bp-color-text-muted);
  }

  .comment-meta {
    display: flex;
    align-items: center;
    gap: var(--bp-space-2) var(--bp-space-3);
    flex-wrap: wrap;
    font-family: var(--bp-font-mono);
    font-size: 0.8125rem;
    color: var(--bp-color-text-muted);
  }

  .status-badge {
    font-family: var(--bp-font-sans);
  }

  .comment-content {
    font-size: 1rem;
    line-height: 1.55;
    margin: 0;
    color: var(--bp-color-text);
    overflow-wrap: anywhere;
  }

  .note-link {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: var(--bp-space-1) var(--bp-space-3);
    min-height: 44px;
    text-decoration: none;
    color: inherit;
    font-size: 0.875rem;
  }

  .note-link:hover .view-note {
    text-decoration: underline;
    text-underline-offset: 4px;
  }

  .note-link:focus-visible {
    outline: none;
    box-shadow: var(--bp-focus-ring);
  }

  .note-title {
    min-width: 0;
    color: var(--bp-color-text-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .view-note {
    color: var(--site-color-accent);
    font-weight: var(--bp-font-weight-medium);
    flex-shrink: 0;
  }

  .loading {
    padding-block: var(--bp-space-4);
  }

  .skeleton-item {
    height: 100px;
    margin-bottom: var(--bp-space-3);
  }
</style>
