<script lang="ts">
import { trackEvent } from '@helpers/datalayer'
import {
  initAuthState,
  isAuthenticatedStore,
  isLoadingStore,
  userStore,
} from '@lib/stores/auth'
import type { User } from 'better-auth/types'
import { onMount } from 'svelte'
import '@be-partner-labs/ds/components/button'
import CommentForm from './CommentForm.svelte'
import CommentItem from './CommentItem.svelte'

interface Comment {
  id: string
  content: string
  parentId: string | null
  depth: number
  userId: string
  isEdited: boolean
  createdAt: string
  editedAt: string | null
  authorName?: string | null
  authorImage?: string | null
  replies?: Comment[]
}

interface Props {
  noteId: string
  lang?: 'en' | 'es'
  turnstileSiteKey?: string
}

const translations = {
  en: {
    comments: 'Comments',
    noComments: 'No comments yet. Be the first to share what you think.',
    loginToComment: 'Sign in to leave a comment.',
    signIn: 'Sign in',
    loadingComments: 'Loading comments…',
    errorLoading: 'Comments could not be loaded. Try again later.',
  },
  es: {
    comments: 'Comentarios',
    noComments:
      'Aún no hay comentarios. Sé el primero en compartir lo que piensas.',
    loginToComment: 'Inicia sesión para dejar un comentario.',
    signIn: 'Iniciar sesión',
    loadingComments: 'Cargando comentarios…',
    errorLoading: 'No se pudieron cargar los comentarios. Intenta más tarde.',
  },
}

let { noteId, lang = 'en', turnstileSiteKey }: Props = $props()

let user = $state<User | null>(null)
let isAuthenticated = $state(false)
let authLoading = $state(true)
let comments = $state<Comment[]>([])
let isLoading = $state(true)
let error = $state<string | null>(null)

const t = $derived(translations[lang])
const total = $derived(countComments(comments))

onMount(() => {
  // The header's LoginButton also calls this; the store keeps one value
  initAuthState()

  const unsubs = [
    userStore.subscribe(v => {
      user = v
    }),
    isAuthenticatedStore.subscribe(v => {
      isAuthenticated = v
    }),
    isLoadingStore.subscribe(v => {
      authLoading = v
    }),
  ]

  fetchComments()

  return () => {
    for (const unsub of unsubs) unsub()
  }
})

async function fetchComments() {
  try {
    const res = await fetch(
      `/api/comments/note/${encodeURIComponent(noteId)}.json`,
      {
        credentials: 'include',
      },
    )
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()
    comments = data.comments || []
    error = null
  } catch {
    error = t.errorLoading
  } finally {
    isLoading = false
  }
}

// The POST response has no author fields: fill them from the signed-in user
function withAuthor(comment: Comment): Comment {
  return {
    isEdited: false,
    editedAt: null,
    replies: [],
    ...comment,
    authorName: comment.authorName ?? user?.name ?? null,
    authorImage: comment.authorImage ?? user?.image ?? null,
  }
}

function handleNewComment(raw: unknown) {
  const newComment = withAuthor(raw as Comment)
  trackEvent({
    event: 'comment_posted',
    note_id: noteId,
    is_reply: Boolean(newComment.parentId),
    lang,
  })
  if (newComment.parentId) {
    comments = addReplyToTree(comments, newComment)
  } else {
    comments = [
      ...comments,
      newComment,
    ]
  }
}

function handleUpdateComment(updated: Comment) {
  comments = updateCommentInTree(comments, updated)
}

function handleDeleteComment(id: string) {
  comments = removeCommentFromTree(comments, id)
}

function openSignIn() {
  trackEvent({
    event: 'comment_signin_click',
    note_id: noteId,
    lang,
  })
  const trigger = document.querySelector<HTMLButtonElement>(
    '.site-header .signin-trigger',
  )
  window.scrollTo({
    top: 0,
    behavior: 'smooth',
  })
  // Hidden on small screens (the nav links collapse): scrolling is enough there
  if (trigger?.offsetParent) trigger.click()
}

function countComments(list: Comment[]): number {
  return list.reduce((acc, c) => acc + 1 + countComments(c.replies || []), 0)
}

function addReplyToTree(list: Comment[], reply: Comment): Comment[] {
  return list.map(c => {
    if (c.id === reply.parentId) {
      return {
        ...c,
        replies: [
          ...(c.replies || []),
          reply,
        ],
      }
    }
    if (c.replies?.length) {
      return {
        ...c,
        replies: addReplyToTree(c.replies, reply),
      }
    }
    return c
  })
}

function updateCommentInTree(list: Comment[], updated: Comment): Comment[] {
  return list.map(c => {
    if (c.id === updated.id)
      return {
        ...c,
        ...updated,
      }
    if (c.replies?.length) {
      return {
        ...c,
        replies: updateCommentInTree(c.replies, updated),
      }
    }
    return c
  })
}

function removeCommentFromTree(list: Comment[], id: string): Comment[] {
  return list
    .filter(c => c.id !== id)
    .map(c => ({
      ...c,
      replies: c.replies ? removeCommentFromTree(c.replies, id) : [],
    }))
}
</script>

<section class="comments" aria-labelledby="comments-title">
  <header class="comments-header">
    <h2 id="comments-title">{t.comments}</h2>
    {#if !isLoading && !error}
      <span class="count">{total}</span>
    {/if}
  </header>

  {#if isLoading}
    <p class="status">{t.loadingComments}</p>
  {:else}
    {#if error}
      <p class="status" role="status">{error}</p>
    {/if}

    {#if isAuthenticated}
      <CommentForm {noteId} onSubmit={handleNewComment} {lang} {turnstileSiteKey} />
    {:else if !authLoading}
      <div class="login-prompt">
        <p>{t.loginToComment}</p>
        <button type="button" class="bp-btn bp-btn--sm bp-btn--secondary" onclick={openSignIn}>
          {t.signIn}
        </button>
      </div>
    {/if}

    {#if !error && comments.length === 0}
      <p class="status">{t.noComments}</p>
    {:else if comments.length > 0}
      <ol class="list">
        {#each comments as comment (comment.id)}
          <li>
            <CommentItem
              {comment}
              {noteId}
              {user}
              onReply={handleNewComment}
              onUpdate={handleUpdateComment}
              onDelete={handleDeleteComment}
              {lang}
              {turnstileSiteKey}
            />
          </li>
        {/each}
      </ol>
    {/if}
  {/if}
</section>

<style>
  .comments {
    display: flex;
    flex-direction: column;
    gap: var(--bp-space-6);
    max-width: 45rem;
  }

  .comments-header {
    display: flex;
    align-items: baseline;
    gap: var(--bp-space-3);
    padding-block-end: var(--bp-space-3);
    border-bottom: 1px solid var(--bp-color-text);
  }

  .comments-header h2 {
    font-size: clamp(1.75rem, 3vw, 2rem);
    padding-block: 0;
  }

  .count {
    font-family: var(--bp-font-mono);
    font-size: 0.875rem;
    color: var(--site-color-accent);
  }

  .status {
    color: var(--bp-color-text-muted);
  }

  .login-prompt {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--bp-space-3);
    padding-block: var(--bp-space-4);
    border-block: 1px solid var(--bp-color-border);
  }

  .login-prompt p {
    margin: 0;
  }

  .list {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .list > li {
    padding-block: var(--bp-space-5);
    border-bottom: 1px solid var(--bp-color-border);
  }

  .list > li:first-child {
    padding-block-start: 0;
  }
</style>
