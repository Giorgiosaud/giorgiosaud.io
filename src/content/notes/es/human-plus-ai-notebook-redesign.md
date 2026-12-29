---
draft: false
title: "Humano + IA: qué cambió después del rediseño, y quién hizo qué"
description: "Una semana después de Midnight and Brass el cuaderno siguió cambiando: sin serifas, un brillo dorado, códigos cortos que puedes escribir, un 404 que habla como un modelo y notas para mí escritas a mano. Este es el registro de esos cambios, cuáles salieron de mi ojo y cuáles de la IA, y por qué una buena base es lo que hace que la dupla funcione."
publishDate: 2026-12-28
cover: ../../../assets/images/human-plus-ai-notebook-redesign.webp
coverAlt: "Una página de cuaderno hecha a dos manos: un lápiz latón encierra un botón en un círculo a mano alzada mientras un panel de código cyan ubica una fila con un marco exacto"
selfHealing: hmnpls
lang: es
category: Development
author: 000001-jorge-saud
collections:
  - frontend
  - ai
tags:
  - diseño
  - ia
  - claude-code
  - design-tokens
  - "2026"
linkedinCopy: |
  Querido notebook jajaja, naaaa vamos al grano: el rediseño no terminó cuando lo mergeé.

  En una semana el cuaderno perdió las serifas, ganó un brillo dorado en el logo, aprendió a abrir un post cuando escribes su código corto y estrenó un 404 que responde como un modelo: "Mi modelo solo fue entrenado con estos posts ;)".

  Todo lo hice con Claude Code. La IA escribió casi todas las líneas. Pero cada cambio empezó conmigo diciendo "esto se ve raro", "los botones están muy grandes" o "me da un poco de miedo escuchar el teclado siempre".

  Lo que aprendí: la IA va rápido cuando la base es buena (tokens, tests, reglas claras). El gusto, el criterio y la voz siguen siendo tuyos. Las notas para mí del sitio lo prueban: la IA escribió los borradores, las que quedaron están en mis palabras.

  Crea una cuenta en el cuaderno y cuéntame en los comentarios qué cambio desharías.
  https://www.giorgiosaud.io/es/cuaderno/hmnpls

  #IA #DiseñoWeb #DesignSystems #ClaudeCode #Frontend
twitterCopy: |
  Querido notebook jajaja, naaaa vamos al grano: una semana de rediseño con Claude Code. La IA escribió el código; cada cambio empezó conmigo diciendo "esto se ve raro". Buena base + gusto humano = la dupla funciona. https://www.giorgiosaud.io/es/cuaderno/hmnpls #IA #DiseñoWeb
---

Querido notebook jajaja, naaaa vamos al grano: hace una semana publiqué [el rediseño Midnight and Brass](https://www.giorgiosaud.io/es/cuaderno/mdnght) y pensé que había terminado. No era así. Este post es el registro de lo que cambió después, y una mirada honesta a qué hizo la IA y qué hice yo.

## La base importa más que el prompt

Todo esto lo construí con Claude Code, en una sola conversación larga. Funcionó por una razón: el proyecto ya tenía una buena base.

- **Tokens.** El sitio está montado sobre [nuestro design system](https://www.giorgiosaud.io/es/cuaderno/tknsbp). Cambiar una fuente o el tamaño de un botón es cambiar un token, no buscar CSS en 100 archivos.
- **Reglas claras.** Nunca reestilizar una clase del DS: se usan tokens de componente o un modificador del sitio. La IA las siguió porque estaban escritas, no porque las adivinó.
- **Tests y un hook de pre-push.** Más de 200 tests y un build completo corren antes de cada push. Atraparon cosas que yo habría publicado.

Con esa base la IA es rápida y casi siempre acierta. Sin ella, habría sido rápida y se habría equivocado.

## El registro: lo que dije y lo que cambió

Casi todos los cambios empezaron con un mensaje corto mío, muchas veces con typos, y una razón muy humana.

**"No me gustan mucho las serifas."** Gloock tenía personalidad, pero nunca la sentí mía. Salió y entró Bricolage Grotesque para los títulos. Un cambio de token más el peso en diez archivos.

**"Quiero brillo en algunos amarillos, como un efecto oro, sutil pero diferenciador."** Ahora el logo y los botones principales tienen un destello latón en el hover. El primer intento no se veía: el DS define `transition` en los botones dentro de una capa que le gana a la del sitio. La IA lo encontró y pasó el efecto a `animation` y `background-image`, que el DS no toca.

**"Veo los botones muy grandes, ¿o son ideas mías?"** No eran ideas mías. Sacamos la variante grande en todos lados y las páginas se calmaron.

**"Hay algo raro en los tags."** Al filtrar y volver a All desaparecían algunos chips. El arreglo fue también una decisión de producto: mostrar solo las colecciones que tienen notas.

**"El título del hero se ve a medio tamaño, y sin la imagen se ve raro."** Cuando se fue el astronauta, el título seguía pensado para media pantalla. Ahora usa todo el ancho en dos líneas.

**"¿Y si el hero pareciera un cuaderno, o es muy poco profesional?"** La duda era real. Lo probamos sutil: una grilla de 1px que se desvanece, una línea de margen color latón y una línea mono con cuántas entradas hay y la fecha de la última. Se quedó.

**"Los inputs se ven gigantes y cuadrados."** Pasaron a ser una sola línea con un subrayado latón que se dibuja al hacer foco, y las áreas de texto largas tienen renglones como un papel.

## Códigos cortos que puedes escribir

Cada nota tiene un código de seis letras. Pregunté: ¿y si alguien escribe uno en cualquier parte de la página y el sitio lo lleva ahí, con algo de magia?

La IA lo construyó escuchando cada tecla. Después dije lo que me incomodaba: **"me da un poco de miedo forzar escuchar el teclado siempre"**. Eso cambió el diseño. Ahora tocas Shift una vez, aparecen seis casillas, escribes el código y presionas Enter. Antes de Shift no se guarda nada. Un código que no existe hace temblar el cuadro. Uno correcto vuela hasta el título del post con una view transition.

Construirlo destapó algo viejo: 26 notas tenían códigos con números o vocales, de antes de que la regla fuera estricta. Nunca funcionaron como links cortos. Recibieron códigos nuevos solo con consonantes, los viejos siguen redirigiendo y sus comentarios se quedaron con ellas. Después también encontré que las notas en español con la URL traducida mandaban su código corto a un 404. También quedó arreglado.

## Las notas para mí (donde lo humano se notó)

Pedí frases cortas de "nota para mí" en el sitio, con mi estilo: agradecimiento a la vida, la familia, la mejora continua, no olvidar de dónde venimos.

La IA escribió los primeros borradores. Eran correctos y genéricos, de esos que podrías imprimir en una taza. Dos ya eran frases que digo siempre, así que se quedaron. El resto lo reescribí con mis palabras:

- "Recuerda que con la familia y con la salud no se hace rollback."
- "Un bug en la vida se recuerda más que en el código: no lo evites, aprende de él."
- "Un último prompt nunca será mejor que un besito de buenas noches."

Esa última la escribí yo, de noche, mientras esta conversación seguía abierta.

El diseño también fue y vino. Primero una línea tranquila en el sidebar. Después "¿y si lo ponemos como marker para que resalte?". Después "en color de resaltador e inclinado, como a mano". Después "se marca todo de una, debería ser línea a línea". Ahora cada nota está al lado del título de cada página, en letra manuscrita, y un resaltador amarillo la va marcando línea por línea. El footer muestra otra distinta, para que una página nunca se repita.

## Un 404 que habla como un modelo

El 404 todavía decía "Houston, tenemos un problema 404", de la época del astronauta. Pedí algo más cercano a la IA: ¿qué respondería un modelo que no tiene la tool que necesita, pero puede sugerir algo?

Ahora dice: "No encuentro esa página. ¿Me permites ofrecerte opciones?". Y sobre las notas sugeridas, una línea mía: "Mi modelo solo fue entrenado con estos posts ;)".

## Entonces, quién hizo qué

Siendo honesto con la repartición:

- **La IA** escribió casi todo el código, encontró por qué los efectos no se veían (capas de CSS, estilos de componente que le ganan a los globales), renombró 26 códigos sin romper links ni comentarios y mantuvo los tests en verde. También propuso la primera versión de casi todas las ideas.
- **Yo** dije qué se veía mal, decidí qué debía hacer el sitio y qué no, puse los límites (no escuchar el teclado todo el tiempo) y escribí cada línea que tiene mi voz.
- **Juntos** iteramos en minutos lo que antes me tomaba un fin de semana.

Lo que la IA no hizo bien sola: todo lo que necesita gusto o voz, y revisar mobile. Y dos veces su CSS perdió contra la cascada antes de que lo notara. Una buena base atrapa casi todo eso. Una persona atrapa el resto.

## Cuéntame qué desharías

Crea una cuenta (con GitHub o email) y deja un comentario: ¿qué cambio de estos desharías, y qué nota para mí agregarías? Las estoy juntando.
