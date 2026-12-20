<script lang="ts">
interface Props {
  comments: Array<{
    id: string
    content: string
    createdAt: string
    note: {
      title: string
      url: string
    } | null
  }>
  lang?: 'en' | 'es'
}

const translations = {
  en: {
    on: 'on',
    viewNote: 'View note',
  },
  es: {
    on: 'en',
    viewNote: 'Ver nota',
  },
}

let { comments, lang = 'en' }: Props = $props()

const t = $derived(translations[lang])

function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  return new Intl.DateTimeFormat(lang, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date)
}
</script>

<ul class="comments-list">
  {#each comments as comment (comment.id)}
    <li class="comment-item">
      <p class="comment-content">{comment.content}</p>
      <div class="comment-meta">
        <time datetime={comment.createdAt}>{formatDate(comment.createdAt)}</time>
        {#if comment.note}
          <span>{t.on} {comment.note.title}</span>
          <a href={comment.note.url}>{t.viewNote} <span aria-hidden="true">→</span></a>
        {/if}
      </div>
    </li>
  {/each}
</ul>

<style>
  .comments-list {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  /* Rows separated by hairlines, no cards */
  .comment-item {
    display: flex;
    flex-direction: column;
    gap: var(--bp-space-2);
    padding-block: var(--bp-space-5);
    border-bottom: 1px solid var(--bp-color-border);
  }

  .comment-content {
    margin: 0;
    font-size: 1.0625rem;
    line-height: 1.6;
    color: var(--bp-color-text);
    overflow-wrap: anywhere;
  }

  .comment-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--bp-space-2) var(--bp-space-4);
    font-family: var(--bp-font-mono);
    font-size: 0.8125rem;
    color: var(--bp-color-text-muted);
  }

  .comment-meta a {
    color: var(--site-color-accent);
    text-decoration: none;
    min-height: 44px;
    display: inline-flex;
    align-items: center;
  }

  .comment-meta a:hover {
    text-decoration: underline;
    text-underline-offset: 4px;
  }

  .comment-meta a:focus-visible {
    outline: none;
    box-shadow: var(--bp-focus-ring);
  }
</style>
