import { buildSkillDocument, SKILLS } from '@helpers/skills'
import type { APIRoute } from 'astro'

export const prerender = true

export function getStaticPaths() {
  return Object.keys(SKILLS.en).map(code => ({
    params: {
      code,
    },
  }))
}

export const GET: APIRoute = ({ params }) => {
  const code = params.code ?? ''
  return new Response(buildSkillDocument(SKILLS.en[code] ?? '', code, 'en'), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
    },
  })
}
