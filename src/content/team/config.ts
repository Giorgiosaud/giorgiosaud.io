import { defineCollection, z } from 'astro:content'
import { glob } from 'astro/loaders'

const teamSchema = z.object({
  draft: z.boolean(),
  alias: z.string(),
  name: z.string(),
  title: z.string(),
  resume: z.string(),
  pathToTranslate: z.string(),
  avatar: z.object({
    src: z.string(),
    alt: z.string(),
  }),
  publishDate: z.string().transform(str => new Date(str)),
  /** Full name for the profile hero (falls back to `name`) */
  fullName: z.string().optional(),
  /** Role and location line under the name */
  headline: z.string().optional(),
  /** Profile links shown as buttons in the hero (first one is primary) */
  links: z
    .array(
      z.object({
        label: z.string(),
        href: z.url(),
      }),
    )
    .optional(),
})

export const equipo = defineCollection({
  loader: glob({
    base: 'src/content/team/es',
    pattern: '*.(md|mdx)',
  }),
  schema: teamSchema,
})

export const team = defineCollection({
  loader: glob({
    base: 'src/content/team/en',
    pattern: '*.(md|mdx)',
  }),
  schema: teamSchema,
})

export default {
  team,
  equipo,
}
