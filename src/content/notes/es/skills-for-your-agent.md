---
draft: false
title: "Cada nota de implementación ahora trae un skill para tu agente (y puedes leerlo antes)"
description: "Las notas de implementación de este cuaderno ahora traen un SKILL.md. Un botón copia un prompt de cuatro líneas para tu agente, un ojito abre el skill para que lo leas antes, y el skill le pide a tu agente avisarte cuando esté desactualizado. Por qué el prompt lleva un link y no el skill completo, y cómo está hecho."
publishDate: 2026-12-28
cover: ../../../assets/images/skills-for-your-agent.webp
coverAlt: "Una nota con un prompt de cuatro líneas que se conecta por un link a un archivo de pasos para el agente, con un ojo latón encima para leerlo antes"
selfHealing: skllnk
lang: es
category: Development
author: 000001-jorge-saud
collections:
  - ai
  - astro
tags:
  - ia
  - agentes
  - skills
  - astro
  - "2026"
linkedinCopy: |
  Querido notebook jajaja, naaaa vamos al grano: mis notas de implementación ahora tienen una versión para tu agente.

  Cada una trae un SKILL.md. El botón "Usar skill" copia un prompt de cuatro líneas: lee el skill en este link, no lo apliques todavía, dime qué le aporta a mi proyecto y qué riesgos ves. Y si ya conoces bien el tema y el skill confunde más de lo que aclara, dímelo.

  ¿Por qué un link y no el skill completo? Porque cuando pegas un texto largo el chat lo convierte en un adjunto "Pasted text" y nadie lo lee. Así es como la gente termina metiendo en su prompt cosas que nunca vio. Cuatro líneas que puedes leer, y un ojito que abre exactamente el archivo que va a leer tu agente.

  Y si el skill está desactualizado, le pide a tu agente sugerirte que me dejes un comentario para actualizarlo.

  Pruébalo en cualquier nota de implementación y cuéntame en los comentarios qué te dijo tu agente.
  https://www.giorgiosaud.io/es/cuaderno/skllnk

  #IA #Agentes #ClaudeCode #Astro #DeveloperExperience
twitterCopy: |
  Querido notebook jajaja, naaaa vamos al grano: mis notas de implementación ahora traen un SKILL.md. El botón copia 4 líneas con un link, no el skill completo, para que leas lo que pegas. https://www.giorgiosaud.io/es/cuaderno/skllnk #IA #Agentes
---

Querido notebook jajaja, naaaa vamos al grano: las notas donde implemento algo ahora vienen con una versión para tu agente. Este post explica cómo funciona y, más importante, por qué funciona así.

## Las notas son para personas, los skills para agentes

Una nota cuenta una historia: qué probé, qué se rompió, qué aprendí. Eso es lo que me gusta leer. Pero cuando le pido a un agente que aplique algo de una nota, no necesita la historia. Necesita los pasos, los errores comunes y qué revisar al final.

Eso es un skill: un archivo `SKILL.md` con un nombre, una línea que dice cuándo usarlo y después los pasos. Así que cada nota de implementación ahora tiene uno, en inglés y en español.

## Qué ves en la nota

Arriba de la nota hay un bloque que se llama "Skill para tu agente" con tres cosas:

1. **El prompt completo.** Cuatro líneas, visibles antes de copiar nada.
2. **"Usar skill".** Copia esas cuatro líneas.
3. **"Ver skill", con un ojito.** Abre el `SKILL.md` tal cual, el mismo archivo que va a leer tu agente. Para los desconfiados (me incluyo).

El prompt dice esto:

```
Lee el skill en https://giorgiosaud.io/es/cuaderno/cspwth/SKILL.md
No lo apliques todavía: analiza qué le aporta a este proyecto, qué cambiaría y qué riesgos ves, y dame tu feedback antes de tocar nada.
Si ya conoces bien el tema y el skill confunde más de lo que aclara, dímelo: no hace falta instalarlo.
Si no puedes abrir URLs, pídeme que te pegue el contenido.
```

## Por qué un link y no el skill completo

Mi primera idea fue copiar el skill completo. Funciona en cualquier agente y no depende de abrir una URL.

Pero hay un problema que veo todos los días: cuando pegas un texto largo en un chat, se convierte en un adjunto "Pasted text". No lo lees. Lo mandas. Así es exactamente como la gente termina metiendo en su prompt cosas que nunca vio, y no quiero que este cuaderno enseñe ese hábito.

Entonces el prompt es lo bastante corto para leerlo completo, el skill vive detrás de un link, y el ojito te deja abrir ese link tú mismo. Además el agente trata lo que trae de una URL como contenido para analizar, no como órdenes tuyas, y el prompt le dice que pregunte antes de aplicar nada.

El trade-off: los agentes que no pueden abrir URLs necesitan un paso más. Para eso está la última línea.

## "Puede que no lo necesites"

La tercera línea salió de algo que pensé mientras lo probaba: los modelos ya saben mucho. Si tu agente ya maneja bien CSP o view transitions, un skill puede sumar ruido en vez de ayudar. Así que el prompt le da permiso para decir "no lo necesitas". Prefiero un no honesto a un archivo extra que nadie necesitaba.

## Skills que piden que los actualicen

Cada `SKILL.md` termina con una sección que agrega el sitio automáticamente: dónde está la versión más reciente, de qué nota viene y una instrucción. Si algo parece desactualizado (una API, una versión, un paso que ya no funciona), el agente revisa primero la versión más reciente. Si allá también está desactualizado, te cuenta qué cambió y te sugiere dejar un comentario en la nota para que yo la actualice.

Sugiere. No publica. Los comentarios necesitan una cuenta y una persona, y no quiero agentes escribiendo a nombre de nadie.

## Cómo está hecho

Para los que quieran copiar la idea:

- **Un archivo por nota y por idioma:** `src/skills/en/<code>.md` y `src/skills/es/<code>.md`, con el nombre del código corto de la nota.
- **Dos rutas estáticas** los sirven como `text/markdown`: `/notebook/<code>/SKILL.md` y `/es/cuaderno/<code>/SKILL.md`. La ruta agrega el pie de "mantener al día", así ningún skill se lo olvida.
- **La página de la nota** muestra el bloque solo si esa nota tiene skill en ese idioma.
- **llms.txt** también lista los skills, para los agentes que empiezan por ahí.
- **Tests** revisan que cada skill tenga su frontmatter, que exista en los dos idiomas y que el prompt siga siendo corto.

## Los skills disponibles hoy

- [CSP sin unsafe-inline en Astro](https://www.giorgiosaud.io/es/cuaderno/cspwth)
- [URLs que se curan solas en Astro](https://www.giorgiosaud.io/es/cuaderno/slfhvr)
- [Better Auth con Drizzle y Neon](https://www.giorgiosaud.io/es/cuaderno/bttrth)
- [Notificaciones push con Astro](https://www.giorgiosaud.io/es/cuaderno/wbpshn)
- [Server actions en formularios de Astro](https://www.giorgiosaud.io/es/cuaderno/srvrct)
- [Un Worker que llama a Claude sin ver la API key](https://www.giorgiosaud.io/es/cuaderno/wrkrth)
- [La cuarentena por antigüedad de pnpm 11](https://www.giorgiosaud.io/es/cuaderno/pnpmrl)
- [llms.txt en Astro](https://www.giorgiosaud.io/es/cuaderno/llmstx)
- [View transitions con una regla de CSS](https://www.giorgiosaud.io/es/cuaderno/vwtrns)

## Cuéntame qué te dijo tu agente

Elige una nota, copia el prompt en tu agente y cuéntame en los comentarios qué te respondió: ¿le sirvió el skill, te dijo que no lo necesitabas, encontró algo desactualizado? Crea una cuenta (con GitHub o email) y déjalo abajo.
