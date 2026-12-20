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
  provider:
    | 'Anthropic'
    | 'Google Cloud'
    | 'AWS'
    | 'Notebook'
    | 'GitHub'
    | 'Community'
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
        id: 'partner-network',
        title: 'Register Be Partner Labs in the Claude Partner Network',
        titleEs: 'Registrar Be Partner Labs en la Claude Partner Network',
        provider: 'Anthropic',
        url: 'https://claude.com/partners',
        hours: 1,
        due: '2027-01-08',
        badge: false,
        why: {
          en: 'Claude certification exams are open only to partner network members. Membership is free.',
          es: 'Los exámenes de certificación de Claude son solo para miembros de la red de partners. La membresía es gratis.',
        },
      },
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
        id: 'cca-f-prep',
        title: 'Architect Foundations exam prep (Anthropic Partner Academy)',
        titleEs:
          'Preparación del examen Architect Foundations (Anthropic Partner Academy)',
        provider: 'Anthropic',
        url: 'https://anthropic-partners.skilljar.com',
        hours: 12,
        due: '2027-04-11',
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
        due: '2027-04-25',
        badge: true,
        why: {
          en: 'Proctored exam. The certification that matters most to me this year.',
          es: 'Examen supervisado. La certificación que más me importa este año.',
        },
      },
      {
        id: 'note-api',
        title: 'Notebook note: how I prepared Claude Certified Architect',
        titleEs: 'Nota en el cuaderno: cómo preparé Claude Certified Architect',
        provider: 'Notebook',
        url: '/notebook',
        hours: 4,
        due: '2027-05-02',
        badge: false,
        why: {
          en: 'Proof of learning, with an AI feature on this site measured with evals.',
          es: 'Prueba de aprendizaje, con una funcionalidad con IA en este sitio medida con evals.',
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
      en: 'Understand cloud architecture end to end, including hybrid links to on-premises systems, with an exam to prove it.',
      es: 'Entender la arquitectura cloud de punta a punta, incluidas las conexiones híbridas con sistemas on premises, con un examen que lo demuestre.',
    },
    steps: [
      {
        id: 'pca-path',
        title: 'Professional Cloud Architect learning path',
        provider: 'Google Cloud',
        url: 'https://www.skills.google/paths/12',
        hours: 40,
        due: '2027-06-20',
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
        due: '2027-07-04',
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
        due: '2027-07-11',
        badge: false,
        why: {
          en: 'Proof of learning, and a guide for whoever comes next.',
          es: 'Prueba de aprendizaje, y una guía para quien venga después.',
        },
      },
    ],
  },
  {
    id: 'ai-cloud-onprem',
    title: {
      en: 'AI on the cloud and on premises',
      es: 'IA en la nube y on premises',
    },
    goal: {
      en: 'Know where an AI workload should run, a managed cloud service or your own GPUs, and certify both sides.',
      es: 'Saber dónde debe correr una carga de IA, en un servicio cloud administrado o en GPUs propias, y certificar ambos lados.',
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
        due: '2027-08-01',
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
        due: '2027-09-05',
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
        due: '2027-09-19',
        badge: true,
        why: {
          en: 'Professional level, not entry level: AI on the biggest cloud.',
          es: 'Nivel profesional, no de entrada: IA en la nube más grande.',
        },
      },
      {
        id: 'nvidia-prep',
        title: 'AI infrastructure and operations fundamentals',
        titleEs: 'Fundamentos de infraestructura y operación de IA',
        provider: 'NVIDIA',
        url: 'https://www.nvidia.com/en-us/learn/certification/ai-infrastructure-operations-associate/',
        hours: 12,
        due: '2027-10-03',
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
        due: '2027-10-10',
        badge: true,
        why: {
          en: 'The on-premises side, certified.',
          es: 'El lado on premises, certificado.',
        },
      },
      {
        id: 'note-aws',
        title:
          'Notebook note: the same agent on Bedrock, on Google Cloud and on premises',
        titleEs:
          'Nota en el cuaderno: el mismo agente en Bedrock, en Google Cloud y on premises',
        provider: 'Notebook',
        url: '/notebook',
        hours: 4,
        due: '2027-10-17',
        badge: false,
        why: {
          en: 'Proof of learning: cost, latency and control, compared.',
          es: 'Prueba de aprendizaje: costo, latencia y control, comparados.',
        },
      },
    ],
  },
  {
    id: 'apply-teach',
    title: {
      en: 'Claude Certified Architect: Professional, and teach it',
      es: 'Claude Certified Architect: Professional, y enseñarlo',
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
        due: '2027-11-14',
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
        due: '2027-11-28',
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
