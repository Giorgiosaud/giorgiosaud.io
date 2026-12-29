/**
 * Skills: an AI-agent version of an implementation note, as a SKILL.md.
 * One file per note and language: src/skills/{en,es}/<selfHealing>.md, served
 * at /notebook/<code>/SKILL.md and /es/cuaderno/<code>/SKILL.md with a footer
 * that points back to the note.
 *
 * Readers never paste the skill itself: they copy a short prompt with the
 * link, so they can read every line they send to their agent.
 */
type Lang = 'en' | 'es'

const SITE = 'https://giorgiosaud.io'

const files = import.meta.glob<string>('/src/skills/*/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})

/** SKILLS.en.cspwth is the raw SKILL.md of that note in English */
export const SKILLS: Record<Lang, Record<string, string>> = {
  en: {},
  es: {},
}
for (const [path, raw] of Object.entries(files)) {
  const [lang, name] = path.split('/').slice(-2)
  if (lang !== 'en' && lang !== 'es') continue
  SKILLS[lang][name.replace(/\.md$/, '')] = raw
}

export function hasSkill(code: string, lang: Lang = 'en'): boolean {
  return code in SKILLS[lang]
}

export function skillPath(code: string, lang: Lang = 'en'): string {
  return lang === 'es'
    ? `/es/cuaderno/${code}/SKILL.md`
    : `/notebook/${code}/SKILL.md`
}

export function skillUrl(code: string, lang: Lang = 'en'): string {
  return `${SITE}${skillPath(code, lang)}`
}

export function noteShortUrl(code: string, lang: Lang = 'en'): string {
  return lang === 'es'
    ? `${SITE}/es/cuaderno/${code}`
    : `${SITE}/notebook/${code}`
}

/** The served SKILL.md: the file plus a footer on keeping it current */
export function buildSkillDocument(
  raw: string,
  code: string,
  lang: Lang = 'en',
): string {
  const footer =
    lang === 'es'
      ? `## Mantener este skill al día

- Versión más reciente: ${skillUrl(code, 'es')}
- Nota original: ${noteShortUrl(code, 'es')}

Si algo aquí parece desactualizado (una API, una versión, un paso que ya no
funciona), revisa primero la versión más reciente. Si allá también está
desactualizado, cuéntale al usuario qué cambió y sugiérele dejar un comentario
en la nota para que el autor la actualice. No publiques el comentario tú.
`
      : `## Keeping this skill current

- Latest version: ${skillUrl(code, 'en')}
- From the note: ${noteShortUrl(code, 'en')}

If something here looks outdated (an API, a version, a step that no longer
works), check the latest version first. If it is outdated there too, tell the
user what changed and suggest they leave a comment on the note so the author
can update it. Do not post the comment yourself.
`
  return `${raw.trimEnd()}\n\n${footer}`
}

/** The short prompt the "Use skill" button copies */
export function buildSkillPrompt(code: string, lang: Lang): string {
  const url = skillUrl(code, lang)
  return lang === 'es'
    ? [
        `Lee el skill en ${url}`,
        'No lo apliques todavía: analiza qué le aporta a este proyecto, qué cambiaría y qué riesgos ves, y dame tu feedback antes de tocar nada.',
        'Si ya conoces bien el tema y el skill confunde más de lo que aclara, dímelo: no hace falta instalarlo.',
        'Si no puedes abrir URLs, pídeme que te pegue el contenido.',
      ].join('\n')
    : [
        `Read the skill at ${url}`,
        "Don't apply it yet: analyze what it brings to this project, what it would change and what risks you see, and give me your feedback before touching anything.",
        "If you already know this well and the skill would confuse more than help, tell me: there's no need to install it.",
        "If you can't open URLs, ask me to paste its content.",
      ].join('\n')
}
