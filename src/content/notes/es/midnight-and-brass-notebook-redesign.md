---
draft: false
title: "Midnight and Brass: por qué rediseñé mi cuaderno (y despedí al astronauta)"
description: "Rediseñé este cuaderno para que se vea como el trabajo de alguien que hace esto en serio: paleta nueva, tres fuentes nuevas, filas en lugar de post-its y un código corto en cada nota. Te cuento qué cambió, las reglas que seguí para que no parezca una plantilla de IA y qué se rompió en el camino."
publishDate: 2026-12-20
cover: ../../../assets/images/midnight-and-brass-notebook-redesign.webp
coverAlt: "Wireframe abstracto del nuevo cuaderno: una banda azul noche con un botón latón junto a una página marfil dividida en filas por líneas finas"
selfHealing: mdnght
lang: es
category: Development
author: 000001-jorge-saud
collections:
  - frontend
  - css
tags:
  - diseño
  - css
  - design-tokens
  - astro
  - "2026"
linkedinCopy: |
  Querido notebook jajaja, naaaa vamos al grano: rediseñé mi cuaderno. El home anterior tenía un astronauta, tarjetas tipo post-it y emojis en cada título. Era divertido, pero no parecía el trabajo de alguien que diseña frontends para bancos.

  El nuevo se llama Midnight & Brass: azul noche, un acento latón y papel marfil. Gloock para los títulos, Schibsted Grotesk para el texto, IBM Plex Mono para fechas y códigos cortos.

  Las reglas que seguí para que no parezca una plantilla de IA:
  → nada de degradados morados ni azules
  → nada de sombras suaves ni tarjetas redondeadas
  → líneas de 1px para separar secciones
  → títulos alineados a la izquierda, no todo centrado

  Todo es cambio de tokens sobre nuestro design system, más layouts nuevos. 104 archivos, un PR.

  Ahora quiero saber qué piensas. Crea tu cuenta en el cuaderno (toma un minuto, con GitHub o correo) y déjame un comentario: ¿de qué quieres que escriba ahora y qué cambiarías del diseño?
  https://www.giorgiosaud.io/es/cuaderno/midnight-and-brass-notebook-redesign-mdnght

  #DiseñoWeb #DesignSystems #CSS #Astro #Frontend
twitterCopy: |
  Querido notebook jajaja, naaaa vamos al grano: despedí al astronauta. Nuevo diseño del cuaderno: azul noche, latón, líneas de 1px, sin degradados ni sombras. Regístrate y cuéntame en los comentarios de qué escribo ahora: https://www.giorgiosaud.io/es/cuaderno/midnight-and-brass-notebook-redesign-mdnght #DiseñoWeb #CSS
---

Querido notebook jajaja, naaaa vamos al grano: hoy quiero escribir sobre el rediseño que estás viendo ahora mismo, por qué lo hice y qué aprendí haciéndolo.

## Por qué cambiar algo que funcionaba

El cuaderno anterior funcionaba. Tenía un astronauta flotando en el home, las notas como post-its inclinados y un emoji en casi cada título. Me gustaba.

El problema era lo que decía de mí. Quiero usar este sitio como mi carta de presentación en LinkedIn, y cuando alguien llegaba desde un post sobre arquitectura o design systems, la primera impresión era "un proyecto personal divertido". No "esta persona diseña frontends para plataformas financieras".

Así que el objetivo era simple: que el sitio se vea como el trabajo de alguien que hace esto en serio.

## Midnight and Brass

Probé varias paletas sobre el home real, con notas reales, antes de elegir. La que quedó es **Midnight & Brass**:

- **Midnight** (`#0b1526`) para el header, el footer y la banda superior de cada página.
- **Brass**, latón (`#c8a24a`), como único acento: los botones principales, el link actual y los códigos cortos.
- **Marfil** como el papel donde lees.

También cambiaron las fuentes, todas desde Fontsource para que nada cargue desde Google:

- **Gloock** para los títulos. Tiene personalidad sin parecer disfraz.
- **Schibsted Grotesk** para el texto.
- **IBM Plex Mono** para fechas y códigos cortos.

## Las reglas para no parecer plantilla de IA

Muchos sitios hechos en los últimos dos años se ven iguales, y se nota cuando un layout salió de un prompt. Antes de escribir CSS anoté lo que no iba a hacer:

1. **Nada de degradados morados ni azules.** Solo color plano.
2. **Nada de sombras suaves ni tarjetas muy redondeadas.** Todos los radios son de 2px y todas las sombras son `none`.
3. **Líneas de 1px para separar secciones.** Las líneas finas hacen el trabajo que antes hacían las tarjetas.
4. **Títulos alineados a la izquierda.** No todo centrado.
5. **Nada de eyebrows.** Esa etiqueta chica en mayúsculas sobre cada título ("FEATURED", "LATEST") está en todas partes. Las saqué todas.

La regla 2 suena exagerada, pero fue la que más cambió el resultado. Sin sombras, el contenido se tiene que ordenar con espacio y líneas, y las páginas quedaron más tranquilas.

## Cómo se construyó: primero los tokens

Este sitio usa [nuestro design system](https://www.giorgiosaud.io/es/cuaderno/bpl-design-system-token-architecture-tknsbp), que tiene cuatro niveles de tokens. Aquí eso pagó: casi todo el cambio de marca fue editar el primer nivel y nada más.

```css
:root {
  --bp-primary: #c8a24a;
  --bp-primary-fg: #0b1526;
  --bp-radius-sm: 2px;
  --bp-radius-md: 2px;
  --bp-radius-lg: 2px;
  --bp-shadow-sm: none;
  --bp-shadow-md: none;
}
```

Cada botón, input y badge del DS lee esos tokens, así que cambiaron sin tocar un solo componente.

Cuando necesité una variante, entró como un **modificador que solo define tokens del componente**. Por ejemplo, el botón pill:

```css
.site-btn--pill {
  --btn-border-radius: var(--bp-radius-full);
}
```

Sin estilos nuevos para `.bp-btn`, sin `!important` y sin estilos inline. El DS tiene un validador que revisa esas reglas, y pasó desde el primer PR.

El dark mode sigue la misma idea. Los colores están escritos con `light-dark()`, así que las bandas, las líneas y los acentos tienen su propio valor en cada tema, sin una segunda hoja de estilos.

## Qué cambió página por página

- **Home:** sin astronauta. Una banda oscura con el título y las notas destacadas, después las últimas notas (una con su portada y el resto en filas), las colecciones con cuántas notas tiene cada una, tres insignias y una banda latón al final.
- **Cuaderno:** los post-its pasaron a ser filas: fecha y código corto a la izquierda, título y descripción a la derecha. El buscador vive en la banda superior.
- **Nota:** una banda oscura con el título y las acciones (resumir con IA, leer en el otro idioma, compartir), un índice que marca dónde vas y el enlace corto listo para copiar.
- **Insignias:** una página nueva que las agrupa por emisor, con un link para verificar cada una.
- **Todo lo demás:** sobre mí, contacto, páginas legales, perfil, dashboard y admin siguen las mismas reglas.

## Los códigos cortos a la vista

Hace tiempo que cada nota tiene un código de seis letras (el de esta es `mdnght`). Es lo que permite que las URLs se reparen solas cuando cambia un título. Hasta ahora estaba escondido en la URL.

Ahora aparece junto a la fecha en cada lista, y la página de la nota tiene un bloque "Enlace corto". Es un detalle, pero hace que los códigos se sientan parte del sitio y no un tema técnico.

Un detalle técnico que sí disfruté: el cuaderno renderiza la primera página en el servidor y la búsqueda renderiza las siguientes en el navegador. Antes cada lado tenía su propia copia del HTML de la tarjeta, y ya no eran iguales. Ahora los dos usan la misma función, que devuelve una fila como string, y tiene sus propios tests.

## Qué se rompió en el camino

Siendo honesto, un rediseño también es una auditoría. Revisando cada página encontré dos cosas que ya estaban rotas antes de que yo tocara nada:

- **Los comentarios.** Un refactor anterior dejó el componente de comentarios como placeholder: mostraba "Comments for" y el ID de la nota, nada más. Durante meses nadie pudo comentar aquí y no me di cuenta. Vuelven en este release, con el diseño nuevo.
- **La página de estado de la cuenta** en el dashboard perdió su lógica de carga en el mismo refactor y mostraba un skeleton para siempre. También quedó arreglada.

El rediseño también lo hice con Claude Code, repartiendo las páginas entre tres agentes en paralelo. A mitad de camino los tres llegaron al límite de uso al mismo tiempo. Retomaron donde quedaron cuando se reinició, pero es un buen recordatorio de revisar lo que deja un agente antes de hacer commit. Así encontré un botón roto en la página 404.

## Números

- 104 archivos cambiados, unas 4.700 líneas agregadas y 3.300 eliminadas.
- 173 tests unitarios pasando.
- 4 componentes viejos eliminados solo del home.

## Cuéntame qué quieres

Ahora que los comentarios funcionan de nuevo, quiero usarlos. Crea tu cuenta (con GitHub o correo) y deja un comentario abajo: ¿de qué tema quieres que escriba ahora y qué cambiarías de este diseño? Si algo se ve raro en tu pantalla, o te gustaba más el astronauta, cuéntamelo también. Todavía estoy ajustando.
