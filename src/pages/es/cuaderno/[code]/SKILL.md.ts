import { buildSkillDocument, SKILLS } from '@helpers/skills'
import type { APIRoute } from 'astro'

export const prerender = true

export function getStaticPaths() {
  return Object.keys(SKILLS.es).map(code => ({
    params: {
      code,
    },
  }))
}

export const GET: APIRoute = ({ params }) => {
  const code = params.code ?? ''
  return new Response(buildSkillDocument(SKILLS.es[code] ?? '', code, 'es'), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
    },
  })
}
