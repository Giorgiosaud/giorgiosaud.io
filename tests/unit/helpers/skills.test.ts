import { describe, expect, it } from 'vitest'
import {
  buildSkillDocument,
  buildSkillPrompt,
  hasSkill,
  SKILLS,
  skillUrl,
} from '../../../src/helpers/skills'

describe('skills', () => {
  it('loads skill files by selfHealing code', () => {
    expect(hasSkill('cspwth', 'en')).toBe(true)
    expect(hasSkill('zzzzzz', 'en')).toBe(false)
  })

  it('every skill exists in both languages', () => {
    expect(Object.keys(SKILLS.es).sort()).toEqual(Object.keys(SKILLS.en).sort())
  })

  it('every skill starts with name and description frontmatter', () => {
    for (const raw of [...Object.values(SKILLS.en), ...Object.values(SKILLS.es)]) {
      expect(raw.startsWith('---\nname: ')).toBe(true)
      expect(raw).toMatch(/^description: .+/m)
    }
  })

  it('the copied prompt is short, links the skill and asks before applying', () => {
    for (const lang of ['en', 'es'] as const) {
      const prompt = buildSkillPrompt('cspwth', lang)
      expect(prompt).toContain(skillUrl('cspwth', lang))
      expect(prompt.split('\n')).toHaveLength(4)
      expect(prompt.length).toBeLessThan(520)
    }
  })

  it('the served document keeps the skill and adds the update footer', () => {
    const doc = buildSkillDocument('---\nname: x\n---\n\nBody', 'cspwth')
    expect(doc.startsWith('---\nname: x')).toBe(true)
    expect(doc).toContain('## Keeping this skill current')
    expect(doc).toContain('https://giorgiosaud.io/notebook/cspwth')
    expect(doc).toContain('Do not post the comment yourself.')
    const es = buildSkillDocument('---\nname: x\n---', 'cspwth', 'es')
    expect(es).toContain('https://giorgiosaud.io/es/cuaderno/cspwth/SKILL.md')
    expect(es).toContain('No publiques el comentario tú.')
  })
})
