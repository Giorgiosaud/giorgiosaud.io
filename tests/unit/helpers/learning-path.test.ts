import { describe, expect, it } from 'vitest'
import {
  learningPath,
  type PathPhase,
  pathProgress,
  stepStatuses,
} from '../../../src/helpers/learning-path'

const phases: PathPhase[] = [
  {
    id: 'p',
    title: { en: 'P', es: 'P' },
    goal: { en: '', es: '' },
    steps: [
      { id: 'a', title: 'A', provider: 'Anthropic', url: '/', hours: 1, due: '2027-01-10', done: '2027-01-05', badge: true, why: { en: '', es: '' } },
      { id: 'b', title: 'B', provider: 'Anthropic', url: '/', hours: 2, due: '2027-01-15', badge: true, why: { en: '', es: '' } },
      { id: 'c', title: 'C', provider: 'Anthropic', url: '/', hours: 3, due: '2027-02-01', badge: false, why: { en: '', es: '' } },
      { id: 'd', title: 'D', provider: 'Anthropic', url: '/', hours: 4, due: '2027-03-01', badge: false, why: { en: '', es: '' } },
    ],
  },
]

describe('stepStatuses', () => {
  it('marks done, overdue, the next pending step and the rest', () => {
    const s = stepStatuses(phases, '2027-01-20')
    expect(s.get('a')).toBe('done')
    expect(s.get('b')).toBe('overdue')
    expect(s.get('c')).toBe('next')
    expect(s.get('d')).toBe('planned')
  })
})

describe('pathProgress', () => {
  it('counts done steps, hours and the last deadline', () => {
    expect(pathProgress(phases)).toEqual({ done: 1, total: 4, hours: 10, deadline: '2027-03-01' })
  })
})

describe('learningPath data', () => {
  const steps = learningPath.flatMap(p => p.steps)
  it('has unique step ids', () => {
    expect(new Set(steps.map(s => s.id)).size).toBe(steps.length)
  })
  it('keeps due dates in order', () => {
    const dues = steps.map(s => s.due)
    expect([...dues].sort()).toEqual(dues)
  })
})
