import { describe, expect, it } from 'vitest'
import {
  learningPath,
  type PathPhase,
  pathProgress,
  stepStatuses,
} from '../../../src/helpers/learning-path'

const why = { en: '', es: '' }
const phases: PathPhase[] = [
  {
    id: 'p',
    title: { en: 'P', es: 'P' },
    goal: why,
    steps: [
      { id: 'a', title: 'A', provider: 'Anthropic', url: '/', hours: 1, due: '2027-01-10', done: '2027-01-05', badge: true, why },
      { id: 'b', title: 'B', provider: 'Anthropic', url: '/', hours: 2, due: '2027-01-15', badge: true, why },
      { id: 'c', title: 'C', provider: 'Anthropic', url: '/', hours: 3, due: '2027-02-01', badge: false, why },
      { id: 'x', title: 'X', provider: 'Anthropic', url: '/', hours: 1, exam: true, badge: true, why },
      { id: 'd', title: 'D', provider: 'Anthropic', url: '/', hours: 4, due: '2027-03-01', badge: false, why },
    ],
  },
  {
    id: 'e',
    extra: true,
    title: { en: 'E', es: 'E' },
    goal: why,
    steps: [
      { id: 'e1', title: 'E1', provider: 'NVIDIA', url: '/', hours: 9, exam: true, badge: true, why },
    ],
  },
]

describe('stepStatuses', () => {
  it('marks done, overdue, next, planned, undated exams and extras', () => {
    const s = stepStatuses(phases, '2027-01-20')
    expect(s.get('a')).toBe('done')
    expect(s.get('b')).toBe('overdue')
    expect(s.get('c')).toBe('next')
    expect(s.get('x')).toBe('open')
    expect(s.get('d')).toBe('planned')
    expect(s.get('e1')).toBe('extra')
  })

  it('never marks an undated exam as overdue', () => {
    expect(stepStatuses(phases, '2030-01-01').get('x')).toBe('open')
  })
})

describe('pathProgress', () => {
  it('counts committed steps, exams, hours and the last training date', () => {
    expect(pathProgress(phases)).toEqual({
      done: 1,
      total: 5,
      examsDone: 0,
      exams: 1,
      hours: 11,
      deadline: '2027-03-01',
    })
  })
})

describe('learningPath data', () => {
  const steps = learningPath.flatMap(p => p.steps)
  it('has unique step ids', () => {
    expect(new Set(steps.map(s => s.id)).size).toBe(steps.length)
  })
  it('keeps training dates in order', () => {
    const dues = steps.flatMap(s => (s.due ? [s.due] : []))
    expect([...dues].sort()).toEqual(dues)
  })
  it('leaves exams and extras without a date', () => {
    for (const phase of learningPath) {
      for (const step of phase.steps) {
        if (step.exam || phase.extra) expect(step.due).toBeUndefined()
      }
    }
  })
  it('avoids February holidays and the Fiestas Patrias week', () => {
    for (const due of steps.flatMap(s => (s.due ? [s.due] : []))) {
      expect(due.slice(5, 7)).not.toBe('02')
      expect(due >= '2027-09-15' && due <= '2027-09-21').toBe(false)
    }
  })
})
