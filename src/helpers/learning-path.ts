/**
 * Public 2027 plan (/learning-path, /es/ruta-de-aprendizaje).
 * Trainings have a target `due` date; exams (`exam: true`) have none on
 * purpose and get booked when their training is done. Phases marked `extra`
 * have no dates at all and never count as overdue.
 * To update progress, set `done` to the completion date (YYYY-MM-DD).
 */
export type Lang = 'en' | 'es'

export interface PathStep {
  id: string
  title: string
  /** Spanish title, when it differs (course names stay in English) */
  titleEs?: string
  provider:
    | 'Anthropic'
    | 'Google Cloud'
    | 'AWS'
    | 'NVIDIA'
    | 'Notebook'
    | 'GitHub'
  url: string
  /** Effort in hours */
  hours: number
  /** Target date, YYYY-MM-DD. Exams and extras have none. */
  due?: string
  /** Certification exam */
  exam?: boolean
  /** Completion date, YYYY-MM-DD */
  done?: string
  badge: boolean
  why: Record<Lang, string>
}

export interface PathPhase {
  id: string
  /** Bonus phase: no dates, not counted in progress */
  extra?: boolean
  title: Record<Lang, string>
  goal: Record<Lang, string>
  steps: PathStep[]
}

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
        id: 'partner-network',
        title: 'Register Be Partner Labs in the Claude Partner Network',
        titleEs: 'Registrar Be Partner Labs en la Claude Partner Network',
        provider: 'Anthropic',
        url: 'https://claude.com/partners',
        hours: 1,
        due: '2027-01-08',
        badge: false,
        why: {
          en: 'Claude certification exams are only open to Claude Partner Network members. I own Be Partner Labs, so this one is on me. Membership is free.',
          es: 'Los exámenes de certificación de Claude son solo para miembros de la Claude Partner Network. Soy owner de Be Partner Labs, así que este paso es mío. La membresía es gratis.',
        },
      },
      {
        id: 'mcp-intro',
        title: 'Introduction to Model Context Protocol',
        provider: 'Anthropic',
        url: 'https://academy.claude.com/courses/introduction-to-model-context-protocol',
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
        url: 'https://academy.claude.com/courses/model-context-protocol-advanced-topics',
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
        url: 'https://academy.claude.com/courses/introduction-to-subagents',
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
        url: 'https://academy.claude.com/courses/introduction-to-agent-skills',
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
        due: '2027-03-07',
        badge: false,
        why: {
          en: 'Proof of learning: a public note with real code.',
          es: 'Prueba de aprendizaje: una nota pública con código real.',
        },
      },
    ],
  },
  {
    id: 'claude-architect-foundations',
    title: {
      en: 'Claude Certified Architect: Foundations',
      es: 'Claude Certified Architect: Foundations',
    },
    goal: {
      en: 'The most important milestone of the year: the Anthropic certification for solution architects, built on the Claude API, the Agent SDK, Claude Code and MCP.',
      es: 'El hito más importante del año: la certificación de Anthropic para arquitectos de soluciones, sobre la API de Claude, el Agent SDK, Claude Code y MCP.',
    },
    steps: [
      {
        id: 'platform-101',
        title: 'Claude Platform 101',
        provider: 'Anthropic',
        url: 'https://academy.claude.com/courses/claude-platform-101',
        hours: 1.5,
        due: '2027-03-14',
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
        url: 'https://academy.claude.com/courses/tool-use-with-the-messages-api',
        hours: 1.5,
        due: '2027-03-21',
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
        url: 'https://academy.claude.com/courses/introduction-to-evals',
        hours: 1,
        due: '2027-03-28',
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
        url: 'https://academy.claude.com/courses/building-with-the-claude-api',
        hours: 9,
        due: '2027-04-25',
        badge: true,
        why: {
          en: 'The most complete Anthropic course, the one with the most weight.',
          es: 'El curso más completo de Anthropic, el que más pesa.',
        },
      },
      {
        id: 'cca-f-prep',
        title: 'Architect Foundations exam prep (Anthropic Partner Academy)',
        titleEs:
          'Preparación del examen Architect Foundations (Anthropic Partner Academy)',
        provider: 'Anthropic',
        url: 'https://anthropic-partners.skilljar.com',
        hours: 12,
        due: '2027-05-16',
        badge: false,
        why: {
          en: 'The official prep course, plus practice on real client architectures.',
          es: 'El curso oficial de preparación, más práctica con arquitecturas reales de clientes.',
        },
      },
      {
        id: 'cca-f-exam',
        title: 'Claude Certified Architect: Foundations exam',
        titleEs: 'Examen Claude Certified Architect: Foundations',
        provider: 'Anthropic',
        url: 'https://www.credly.com/org/anthropic/badge/claude-certified-architect-foundations',
        hours: 2,
        exam: true,
        badge: true,
        why: {
          en: 'Proctored exam. No date on purpose: I book it when the training is done.',
          es: 'Examen supervisado. Sin fecha a propósito: lo agendo cuando termine el training.',
        },
      },
      {
        id: 'note-api',
        title: 'Notebook note: how I prepared Claude Certified Architect',
        titleEs: 'Nota en el cuaderno: cómo preparé Claude Certified Architect',
        provider: 'Notebook',
        url: '/notebook',
        hours: 4,
        due: '2027-05-30',
        badge: false,
        why: {
          en: 'Proof of learning, with an AI feature on this site measured with evals.',
          es: 'Prueba de aprendizaje, con una funcionalidad con IA en este sitio medida con evals.',
        },
      },
    ],
  },
  {
    id: 'ai-on-aws',
    title: {
      en: 'AI on AWS',
      es: 'IA en AWS',
    },
    goal: {
      en: 'Generative AI in production on the biggest cloud, at professional level: the step that moves the title, not only the knowledge.',
      es: 'IA generativa en producción en la nube más grande, a nivel profesional: el paso que mueve el título, no solo el conocimiento.',
    },
    steps: [
      {
        id: 'aws-aip-classes',
        title: 'Becoming an AI Practitioner, parts 1 to 5 (AWS Skills Center)',
        titleEs:
          'Becoming an AI Practitioner, partes 1 a 5 (AWS Skills Center)',
        provider: 'AWS',
        url: 'https://educationprograms.skillbuilder.aws/skillscenters/dashboard',
        hours: 15,
        due: '2027-06-27',
        badge: false,
        why: {
          en: 'Live classes as a base: Bedrock, prompts, customization and responsible AI.',
          es: 'Clases en vivo como base: Bedrock, prompts, personalización e IA responsable.',
        },
      },
      {
        id: 'aws-genai-prep',
        title:
          'Exam Prep Plan: AWS Certified Generative AI Developer, Professional',
        provider: 'AWS',
        url: 'https://skillbuilder.aws/',
        hours: 30,
        due: '2027-08-29',
        badge: false,
        why: {
          en: 'The official prep on AWS Skill Builder: RAG, agents and GenAI in production.',
          es: 'La preparación oficial en AWS Skill Builder: RAG, agentes e IA generativa en producción.',
        },
      },
      {
        id: 'aws-genai-exam',
        title:
          'AWS Certified Generative AI Developer, Professional (AIP-C01) exam',
        titleEs:
          'Examen AWS Certified Generative AI Developer, Professional (AIP-C01)',
        provider: 'AWS',
        url: 'https://aws.amazon.com/certification/certified-generative-ai-developer-professional/',
        hours: 3.5,
        exam: true,
        badge: true,
        why: {
          en: 'Professional level, not entry level: AI on the biggest cloud.',
          es: 'Nivel profesional, no de entrada: IA en la nube más grande.',
        },
      },
      {
        id: 'note-aws',
        title: 'Notebook note: the same agent on Bedrock and on the Claude API',
        titleEs:
          'Nota en el cuaderno: el mismo agente en Bedrock y en la API de Claude',
        provider: 'Notebook',
        url: '/notebook',
        hours: 4,
        due: '2027-09-12',
        badge: false,
        why: {
          en: 'Proof of learning: cost, latency and control, compared.',
          es: 'Prueba de aprendizaje: costo, latencia y control, comparados.',
        },
      },
    ],
  },
  {
    id: 'claude-architect-professional',
    title: {
      en: 'Claude Certified Architect: Professional',
      es: 'Claude Certified Architect: Professional',
    },
    goal: {
      en: 'Close the year with the advanced Anthropic certification, the step from solutions architect to AI architect, and turn it into code other people can use.',
      es: 'Cerrar el año con la certificación avanzada de Anthropic, el paso de arquitecto de soluciones a arquitecto de IA, y convertirlo en código que otros puedan usar.',
    },
    steps: [
      {
        id: 'cca-p-prep',
        title: 'Architect Professional exam prep (Anthropic Partner Academy)',
        titleEs:
          'Preparación del examen Architect Professional (Anthropic Partner Academy)',
        provider: 'Anthropic',
        url: 'https://anthropic-partners.skilljar.com',
        hours: 15,
        due: '2027-10-31',
        badge: false,
        why: {
          en: 'Governance, integration architecture and evaluation at enterprise scale.',
          es: 'Gobernanza, arquitectura de integraciones y evaluación a escala enterprise.',
        },
      },
      {
        id: 'oss-mcp',
        title: 'Open source MCP server for this notebook',
        titleEs: 'Servidor MCP open source para este cuaderno',
        provider: 'GitHub',
        url: 'https://github.com/giorgiosaud',
        hours: 12,
        due: '2027-11-21',
        badge: false,
        why: {
          en: 'Everything from phases 1 and 2, as code anyone can read.',
          es: 'Todo lo de las fases 1 y 2, como código que cualquiera puede leer.',
        },
      },
      {
        id: 'cca-p-exam',
        title: 'Claude Certified Architect: Professional exam',
        titleEs: 'Examen Claude Certified Architect: Professional',
        provider: 'Anthropic',
        url: 'https://www.credly.com/org/anthropic/badge/claude-certified-architect-professional',
        hours: 2,
        exam: true,
        badge: true,
        why: {
          en: 'The advanced level, after a year of designing with Claude.',
          es: 'El nivel avanzado, después de un año diseñando con Claude.',
        },
      },
      {
        id: 'note-retro',
        title: 'Notebook note: 2027 retrospective',
        titleEs: 'Nota en el cuaderno: retrospectiva 2027',
        provider: 'Notebook',
        url: '/notebook',
        hours: 4,
        due: '2027-12-19',
        badge: false,
        why: {
          en: 'What I finished, what I missed and why.',
          es: 'Qué terminé, qué no cumplí y por qué.',
        },
      },
    ],
  },
  {
    id: 'extras',
    extra: true,
    title: {
      en: 'Extras, if there is energy left',
      es: 'Extras, si sobra energía',
    },
    goal: {
      en: 'The cloud base and the on-premises side. No dates on purpose: they never show as overdue, and they count as a bonus if they happen.',
      es: 'La base cloud y el lado on premises. Sin fechas a propósito: nunca aparecen como atrasados, y si pasan, cuentan como bonus.',
    },
    steps: [
      {
        id: 'pca-path',
        title: 'Professional Cloud Architect learning path',
        provider: 'Google Cloud',
        url: 'https://www.skills.google/paths/12',
        hours: 40,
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
        exam: true,
        badge: true,
        why: {
          en: 'The goal of the whole path.',
          es: 'La meta de toda la ruta.',
        },
      },
      {
        id: 'nvidia-prep',
        title: 'AI infrastructure and operations fundamentals',
        titleEs: 'Fundamentos de infraestructura y operación de IA',
        provider: 'NVIDIA',
        url: 'https://www.nvidia.com/en-us/learn/certification/ai-infrastructure-operations-associate/',
        hours: 12,
        badge: false,
        why: {
          en: 'GPUs, data centers and running models on your own hardware.',
          es: 'GPUs, data centers y correr modelos en hardware propio.',
        },
      },
      {
        id: 'nvidia-exam',
        title:
          'NVIDIA-Certified Associate: AI Infrastructure and Operations exam',
        titleEs:
          'Examen NVIDIA-Certified Associate: AI Infrastructure and Operations',
        provider: 'NVIDIA',
        url: 'https://www.nvidia.com/en-us/learn/certification/ai-infrastructure-operations-associate/',
        hours: 1,
        exam: true,
        badge: true,
        why: {
          en: 'The on-premises side, certified.',
          es: 'El lado on premises, certificado.',
        },
      },
    ],
  },
]

export type StepStatus =
  'done' | 'overdue' | 'next' | 'planned' | 'open' | 'extra'

/**
 * Status of every step on a given day. The first pending dated step is
 * "next"; undated steps are "open" (book when ready), extras are "extra".
 */
export function stepStatuses(
  phases: PathPhase[],
  today: string,
): Map<string, StepStatus> {
  const statuses = new Map<string, StepStatus>()
  let nextAssigned = false
  for (const phase of phases) {
    for (const step of phase.steps) {
      if (step.done) statuses.set(step.id, 'done')
      else if (phase.extra) statuses.set(step.id, 'extra')
      else if (!step.due) statuses.set(step.id, 'open')
      else if (step.due < today) statuses.set(step.id, 'overdue')
      else if (!nextAssigned) {
        statuses.set(step.id, 'next')
        nextAssigned = true
      } else statuses.set(step.id, 'planned')
    }
  }
  return statuses
}

/** Progress of the committed phases (extras left out). */
export function pathProgress(phases: PathPhase[]) {
  const steps = phases
    .filter(phase => !phase.extra)
    .flatMap(phase => phase.steps)
  const exams = steps.filter(step => step.exam)
  return {
    done: steps.filter(step => step.done).length,
    total: steps.length,
    examsDone: exams.filter(step => step.done).length,
    exams: exams.length,
    hours: steps.reduce((sum, step) => sum + step.hours, 0),
    deadline: steps.reduce(
      (max, step) => (step.due && step.due > max ? step.due : max),
      '',
    ),
  }
}
