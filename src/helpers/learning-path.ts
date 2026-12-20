/**
 * Public learning path (/learning-path, /es/ruta-de-aprendizaje).
 * To update progress, set `done` to the completion date (YYYY-MM-DD) of a
 * step. Steps past their `due` date and not done show as overdue.
 */
export type Lang = 'en' | 'es'

export interface PathStep {
  id: string
  title: string
  /** Spanish title, when it differs (course names stay in English) */
  titleEs?: string
  provider: 'Anthropic' | 'Google Cloud' | 'Notebook'
  url: string
  /** Effort in hours */
  hours: number
  /** Target date, YYYY-MM-DD */
  due: string
  /** Completion date, YYYY-MM-DD */
  done?: string
  badge: boolean
  why: Record<Lang, string>
}

export interface PathPhase {
  id: string
  title: Record<Lang, string>
  goal: Record<Lang, string>
  steps: PathStep[]
}

const academy = (slug: string) => `https://academy.claude.com/courses/${slug}`

export const learningPath: PathPhase[] = [
  {
    id: 'agents-mcp',
    title: {
      en: 'Agents and MCP',
      es: 'Agentes y MCP',
    },
    goal: {
      en: 'Back what I already write about agents and MCP with formal training.',
      es: 'Respaldar con formación lo que ya escribo sobre agentes y MCP.',
    },
    steps: [
      {
        id: 'mcp-intro',
        title: 'Introduction to Model Context Protocol',
        provider: 'Anthropic',
        url: academy('introduction-to-model-context-protocol'),
        hours: 1,
        due: '2027-01-10',
        badge: true,
        why: {
          en: 'The base for the MCP and WebMCP notes.',
          es: 'La base de las notas sobre MCP y WebMCP.',
        },
      },
      {
        id: 'mcp-advanced',
        title: 'Model Context Protocol: Advanced topics',
        provider: 'Anthropic',
        url: academy('model-context-protocol-advanced-topics'),
        hours: 1.5,
        due: '2027-01-17',
        badge: true,
        why: {
          en: 'Transports, auth and production concerns for MCP servers.',
          es: 'Transportes, autenticación y producción para servidores MCP.',
        },
      },
      {
        id: 'subagents',
        title: 'Introduction to subagents',
        provider: 'Anthropic',
        url: academy('introduction-to-subagents'),
        hours: 0.75,
        due: '2027-01-24',
        badge: false,
        why: {
          en: 'How I already split work between agents, done properly.',
          es: 'Cómo ya reparto trabajo entre agentes, pero bien hecho.',
        },
      },
      {
        id: 'agent-skills',
        title: 'Introduction to agent skills',
        provider: 'Anthropic',
        url: academy('introduction-to-agent-skills'),
        hours: 1,
        due: '2027-01-31',
        badge: false,
        why: {
          en: 'Packaging repeatable work for agents.',
          es: 'Empaquetar trabajo repetible para agentes.',
        },
      },
      {
        id: 'note-mcp',
        title: 'Notebook note: what I learned building with MCP',
        titleEs: 'Nota en el cuaderno: lo que aprendí construyendo con MCP',
        provider: 'Notebook',
        url: '/notebook',
        hours: 4,
        due: '2027-02-07',
        badge: false,
        why: {
          en: 'Proof of learning: a public note with real code.',
          es: 'Prueba de aprendizaje: una nota pública con código real.',
        },
      },
    ],
  },
  {
    id: 'claude-api',
    title: {
      en: 'Building on the Claude API',
      es: 'Construir sobre la API de Claude',
    },
    goal: {
      en: 'Design AI features end to end, from tool use to evals.',
      es: 'Diseñar funcionalidades con IA de punta a punta, desde tool use hasta evals.',
    },
    steps: [
      {
        id: 'platform-101',
        title: 'Claude Platform 101',
        provider: 'Anthropic',
        url: academy('claude-platform-101'),
        hours: 1.5,
        due: '2027-02-14',
        badge: true,
        why: {
          en: 'The map of the platform before going deep.',
          es: 'El mapa de la plataforma antes de profundizar.',
        },
      },
      {
        id: 'tool-use',
        title: 'Tool use with the Messages API',
        provider: 'Anthropic',
        url: academy('tool-use-with-the-messages-api'),
        hours: 1.5,
        due: '2027-02-21',
        badge: true,
        why: {
          en: 'The core of every agent I design for clients.',
          es: 'El núcleo de cada agente que diseño para clientes.',
        },
      },
      {
        id: 'evals',
        title: 'Introduction to evals',
        provider: 'Anthropic',
        url: academy('introduction-to-evals'),
        hours: 1,
        due: '2027-02-28',
        badge: true,
        why: {
          en: 'Measuring quality instead of trusting demos.',
          es: 'Medir la calidad en vez de confiar en demos.',
        },
      },
      {
        id: 'claude-api',
        title: 'Building with the Claude API',
        provider: 'Anthropic',
        url: academy('building-with-the-claude-api'),
        hours: 9,
        due: '2027-03-28',
        badge: true,
        why: {
          en: 'The most complete Anthropic course, the one with the most weight.',
          es: 'El curso más completo de Anthropic, el que más pesa.',
        },
      },
      {
        id: 'note-api',
        title: 'Notebook note: an AI feature with evals',
        titleEs: 'Nota en el cuaderno: una funcionalidad con IA y sus evals',
        provider: 'Notebook',
        url: '/notebook',
        hours: 4,
        due: '2027-04-04',
        badge: false,
        why: {
          en: 'Proof of learning: a feature on this site, measured.',
          es: 'Prueba de aprendizaje: una funcionalidad en este sitio, medida.',
        },
      },
    ],
  },
  {
    id: 'cloud-architect',
    title: {
      en: 'Cloud architecture certification',
      es: 'Certificación de arquitectura cloud',
    },
    goal: {
      en: 'An exam-backed certification for the title I already use: Solutions Architect.',
      es: 'Una certificación con examen para el título que ya uso: Solutions Architect.',
    },
    steps: [
      {
        id: 'pca-path',
        title: 'Professional Cloud Architect learning path',
        provider: 'Google Cloud',
        url: 'https://www.skills.google/paths/12',
        hours: 40,
        due: '2027-05-31',
        badge: true,
        why: {
          en: 'The official preparation, with skill badges along the way.',
          es: 'La preparación oficial, con skill badges en el camino.',
        },
      },
      {
        id: 'pca-exam',
        title: 'Professional Cloud Architect exam',
        provider: 'Google Cloud',
        url: 'https://cloud.google.com/learn/certification/cloud-architect',
        hours: 2,
        due: '2027-06-30',
        badge: true,
        why: {
          en: 'The goal of the whole path.',
          es: 'La meta de toda la ruta.',
        },
      },
      {
        id: 'note-pca',
        title: 'Notebook note: how I prepared the certification',
        titleEs: 'Nota en el cuaderno: cómo preparé la certificación',
        provider: 'Notebook',
        url: '/notebook',
        hours: 4,
        due: '2027-07-07',
        badge: false,
        why: {
          en: 'Proof of learning, and a guide for whoever comes next.',
          es: 'Prueba de aprendizaje, y una guía para quien venga después.',
        },
      },
    ],
  },
]

export type StepStatus = 'done' | 'overdue' | 'next' | 'planned'

/** Status of every step on a given day: the first pending step is "next". */
export function stepStatuses(
  phases: PathPhase[],
  today: string,
): Map<string, StepStatus> {
  const statuses = new Map<string, StepStatus>()
  let nextAssigned = false
  for (const step of phases.flatMap(phase => phase.steps)) {
    if (step.done) {
      statuses.set(step.id, 'done')
    } else if (step.due < today) {
      statuses.set(step.id, 'overdue')
    } else if (!nextAssigned) {
      statuses.set(step.id, 'next')
      nextAssigned = true
    } else {
      statuses.set(step.id, 'planned')
    }
  }
  return statuses
}

export function pathProgress(phases: PathPhase[]) {
  const steps = phases.flatMap(phase => phase.steps)
  const done = steps.filter(step => step.done).length
  return {
    done,
    total: steps.length,
    hours: steps.reduce((sum, step) => sum + step.hours, 0),
    deadline: steps.reduce(
      (max, step) => (step.due > max ? step.due : max),
      '',
    ),
  }
}
