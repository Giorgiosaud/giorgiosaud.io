/**
 * "Note to self" lines shown around the notebook (footer on every page, the
 * margin of each note). One is picked at random on each visit.
 *
 * Approved by the owner: every line has to sound like the owner (gratitude,
 * family, continuous improvement, never forgetting where we come from,
 * staying human next to AI). Add new ones only after the owner approves them.
 */
export const NOTES_TO_SELF: ReadonlyArray<{
  en: string
  es: string
}> = [
  {
    en: 'A day without learning is a lost day.',
    es: 'Un día sin aprender es un día perdido.',
  },
  {
    en: "Never forget where you come from: it tells you where you're going.",
    es: 'Nunca olvides de dónde vienes: eso te dice hacia dónde vas.',
  },
  {
    en: "AI won't replace the humans who didn't dehumanize themselves.",
    es: 'La IA no va a reemplazar a los humanos que no se deshumanizaron.',
  },
  {
    en: 'Family first; the code can wait one commit.',
    es: 'Primero la familia; el código puede esperar un commit.',
  },
  {
    en: 'Grateful for every bug that taught me something.',
    es: 'Gracias a la vida por cada bug que me enseñó algo.',
  },
  {
    en: 'Continuous improvement: 1% better than yesterday is progress.',
    es: 'Mejora continua: 1% mejor que ayer ya es avanzar.',
  },
  {
    en: "Tools change; the will to learn shouldn't.",
    es: 'Las herramientas cambian; las ganas de aprender no deberían.',
  },
  {
    en: 'Behind every system there are people: design for them.',
    es: 'Detrás de cada sistema hay personas: diseña para ellas.',
  },
  {
    en: "Don't fear failing in public: it may be your best success.",
    es: 'No temas fallar en público: puede ser tu mejor éxito.',
  },
  {
    // The owner's own words
    en: 'One last prompt will never beat a goodnight kiss.',
    es: 'Un último prompt nunca será mejor que un besito de buenas noches.',
  },
  {
    en: 'Grateful to have made it this far, eager to go further.',
    es: 'Agradecido de haber llegado hasta aquí, con ganas de ir más lejos.',
  },
]
