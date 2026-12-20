import { defineCollection, z } from 'astro:content'
import { glob } from 'astro/loaders'

const pageSchema = z.object({
  title: z.string(),
  description: z.string(),
  pathToTranslate: z.string(),
  /** Page title shown in the hero (the SEO title stays in `title`) */
  heading: z.string().optional(),
  /** Short intro shown under the hero title */
  lede: z.string().optional(),
})

export const pages = defineCollection({
  loader: glob({
    base: 'src/content/pages/en',
    pattern: '*.(md|mdx)',
  }),
  schema: pageSchema,
})

export const paginas = defineCollection({
  loader: glob({
    base: 'src/content/pages/es',
    pattern: '*.(md|mdx)',
  }),
  schema: pageSchema,
})

export default {
  pages,
  paginas,
}
