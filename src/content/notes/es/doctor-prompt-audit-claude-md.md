---
draft: false
title: "Corrí /doctor prompt-audit en mis CLAUDE.md: cero gritos, varios datos viejos"
description: "Cómo usar /doctor prompt-audit de Claude Code para revisar los CLAUDE.md, las reglas de memoria y los skills que carga tu agente, qué revisa, qué no toca y qué encontró en este cuaderno: no prompts de modelos antiguos, sino documentación que se quedó atrás del código."
publishDate: 2026-12-28
cover: ../../../assets/images/doctor-prompt-audit-claude-md.webp
coverAlt: "Un documento con cinco líneas resaltadas frente a un panel de código cyan; una lupa latón muestra que esas líneas ya no coinciden con el código"
selfHealing: dctrpr
lang: es
category: Development
author: 000001-jorge-saud
collections:
  - ai
tags:
  - ai
  - claude-code
  - agents
  - "2026"
linkedinCopy: |
  Querido notebook jajaja, naaaa vamos al grano: audité las instrucciones que mi agente lee en cada sesión.

  En Claude Code corrí /doctor prompt-audit sobre este cuaderno: 13 CLAUDE.md, mi archivo global, mis reglas de memoria y mis skills personales. Busca texto escrito para modelos anteriores (MUST en mayúsculas, "piensa paso a paso", "revisa dos veces tu trabajo") e instrucciones que el código dejó atrás.

  Gritos, ninguno. Lo que sí encontró: cinco datos desactualizados. Una fuente que saqué en el rediseño, una regex que permitía códigos que el sitio rechaza, un import que el repo ya no usa. Cosas chicas, pero un agente confía más en el CLAUDE.md que en una suposición.

  ¿Hace cuánto revisaste los tuyos? Cuéntame en los comentarios qué encontraste.
  https://www.giorgiosaud.io/es/cuaderno/dctrpr

  #AI #ClaudeCode #Agents #DeveloperExperience
twitterCopy: |
  Querido notebook jajaja, naaaa vamos al grano: corrí /doctor prompt-audit en mis CLAUDE.md. Cero prompts en mayúsculas, pero cinco datos que el código dejó atrás. https://www.giorgiosaud.io/es/cuaderno/dctrpr #AI #ClaudeCode
---

Querido notebook jajaja, naaaa vamos al grano, hoy quiero escribir de las instrucciones que mi agente lee antes de tocar este repo, y de cómo las audité.

En cada sesión, Claude Code carga el `CLAUDE.md` de la raíz, los de cada carpeta donde trabaja, mi archivo global en `~/.claude/`, mis reglas de memoria y las descripciones de mis skills. Casi todo eso lo escribí hace meses, parte para modelos anteriores, y nadie lo había revisado desde entonces. Así que corrí `/doctor prompt-audit`.

## Cómo se usa

En Claude Code, dentro del proyecto:

```
/doctor prompt-audit
```

Eso es todo. Puedes agregar una frase después para acotar el alcance, pero sin nada más audita la configuración que se carga en ese proyecto. No se detiene a preguntar: anota sus supuestos (alcance, modelo objetivo) al inicio del informe y sigue. El modelo objetivo es el de tu sesión, porque una línea que ayudaba a un modelo puede estorbarle al siguiente.

## Qué revisa

Trabaja en cuatro grupos:

1. **Texto escrito para modelos anteriores.** `MUST` y `NEVER` en mayúsculas por todos lados, "piensa paso a paso", "revisa dos veces tu trabajo", límites de palabras, reglas que le dicen al modelo que no use herramientas. Los modelos actuales siguen el system prompt muy de cerca, así que gritarles los hace exagerar.
2. **Archivos de configuración frágiles.** Rutas, comandos y versiones que ya no existen; dos archivos que dicen cosas distintas sobre lo mismo; reglas de aprobación tan amplias que el agente se frena en trabajo rutinario.
3. **Descripciones de herramientas.** Acá el consejo va al revés: describir más, no menos.
4. **Configuración de requests y arquitectura**, para apps que llaman a la API. No es mi caso.

## Qué no toca

Esta es la parte que me dio confianza:

- No lee archivos de settings, `.mcp.json` ni `.env`, y lo dice en el informe.
- No corre el código de tu proyecto. Revisa que rutas y scripts existan leyendo, no ejecutando.
- Entrega un informe (archivo y línea, el patrón, por qué quedó viejo, confianza) y un diff propuesto. No aplica nada si no se lo pides.
- Para lo que está fuera del proyecto, como tu `~/.claude/CLAUDE.md` global, te avisa que el cambio afecta a todos tus proyectos.

## Qué encontró acá

El grupo 1 salió vacío: nada en mayúsculas, nada de "piensa paso a paso". Me dio un poco de orgullo.

Los hallazgos estaban todos en el grupo 2, y eran todos del mismo tipo: **el código cambió y el `CLAUDE.md` no.**

- El archivo raíz seguía nombrando `@fontsource/gloock` como fuente de títulos. La reemplacé por Bricolage Grotesque en el rediseño.
- Tres archivos describían el código `selfHealing` como "6 caracteres, sin vocales ni guiones". La regex real solo acepta consonantes minúsculas. Los dígitos son justo lo que rompió algunos links antes, y la documentación todavía los permitía.
- La guía para crear collections importaba `z` desde `astro:content`; el repo lo importa desde `astro/zod`.
- La guía del portafolio daba `9abcdf` como ejemplo de código sin vocales. Tiene una `a`.
- La guía de insignias no decía que una imagen de un origen nuevo hay que agregarla a la CSP, o falla un test.

Nada dramático. Pero un agente confía más en el `CLAUDE.md` que en una suposición, así que una línea vieja es un bug esperando la próxima sesión. Arreglé los cinco en un PR.

## Con qué me quedo

Esperaba encontrar mañas viejas de prompting y encontré documentación que se quedó atrás. La solución no es escribir más reglas, es mantener verdaderas las pocas que hay. Una de las notas para mí de este sitio lo dice mejor que yo: menos es más, si ya lo sabes, ¿para qué decírselo a tu IA?

¿Ya auditaste los archivos que lee tu agente? Cuéntame en los comentarios qué apareció.
