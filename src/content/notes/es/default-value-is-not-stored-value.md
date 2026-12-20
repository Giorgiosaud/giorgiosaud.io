---
draft: true
title: "Un defaultValue no es un valor guardado"
description: "Leí defaultValue: 'Know more' en el schema de un CMS y afirmé, muy seguro, que cinco registros mostraban 'Know more'. La base de datos decía otra cosa. Por qué la configuración no son los datos, y la regla que sigo ahora, sobre todo cuando hay agentes de IA que actúan sobre lo que dicen los otros."
publishDate: 2026-12-20
cover: ../../../assets/images/default-value-is-not-stored-value.webp
coverAlt: "Un formulario plantilla con un campo de ejemplo apagado junto a un cilindro de base de datos cuyas filas brillan cada una con un valor distinto"
selfHealing: dfltvl
lang: es
category: Development
author: 000001-jorge-saud
collections:
  - backend
  - ai
tags:
  - cms
  - payload
  - bases-de-datos
  - agentes-ia
  - verificación
  - "2026"
linkedinCopy: |
  Querido notebook jajaja, naaaa vamos al grano, hoy quiero escribir de un error que se cometió en una frase y que se habría pagado con cinco registros buenos.

  Estaba escribiendo una spec de textos para una sección de un CMS. En el schema leí defaultValue: 'Know more' en la etiqueta de un botón y afirmé que los cinco registros mostraban "Know more". Hasta pedí una acción en el admin para limpiarlos.

  Otra sesión revisó la base real. Los cinco tenían etiquetas reales y específicas. Un defaultValue se aplica cuando se crea un documento, nunca cuando se lee. Lo sabía. Había escrito esa misma regla unas líneas más arriba.

  Con varias sesiones de IA trabajando en paralelo y actuando sobre lo que dicen las otras, esa frase habría reemplazado cinco buenos CTAs por una etiqueta genérica. Ahora la regla es simple: antes de afirmar algo sobre el contenido guardado, lo consulto o digo "no verificado" en la misma frase.

  Inicia sesión y cuéntame qué afirmaste mirando solo la configuración y los datos te contradijeron 👇
  https://giorgiosaud.io/es/cuaderno/dfltvl

  #BasesDeDatos #CMS #IA #Agentes #DesarrolloWeb #LaConfigNoSonLosDatos #ConsultaAntesDeAfirmar
twitterCopy: |
  Querido notebook jajaja, naaaa vamos al grano: un defaultValue se aplica al crear, nunca al leer. Lo olvidé y casi borro cinco registros buenos: https://giorgiosaud.io/es/cuaderno/dfltvl #LaConfigNoSonLosDatos
---

Querido notebook jajaja, naaaa vamos al grano, hoy quiero escribir de un error que se cometió en una frase y que se habría pagado con cinco registros buenos.

## Qué pasó

Estaba escribiendo una spec de textos para una sección del sitio de un cliente: una grilla de familias de productos, cada una con un botón de llamada a la acción. El schema del CMS tenía esto en la etiqueta del botón:

```ts
{
  name: 'ctaLabel',
  type: 'text',
  defaultValue: 'Know more',
}
```

Así que escribí, muy seguro, que las cinco familias mostraban "Know more", y pedí una acción en el admin para limpiarlas y que los editores escribieran etiquetas reales.

Otra sesión revisó la base de producción, restaurada desde un respaldo. Las cinco familias tenían etiquetas reales, cada una específica de su producto. Ninguna mostraba "Know more".

Lo peor: unas líneas más arriba, en el mismo mensaje, yo había escrito que los valores por defecto de los bloques solo se aplican cuando el bloque se crea. Conocía la regla. Solo no la apliqué al campo que tenía enfrente.

## Por qué un defaultValue no te dice qué está guardado

En la mayoría de los CMS y ORMs, un `defaultValue` es algo que el sistema completa **cuando se crea un documento** y el campo viene vacío. Después de eso, el campo tiene lo que esté guardado. Los editores lo cambian, las importaciones lo sobrescriben, las migraciones lo rellenan.

Leer el schema te dice con qué arranca un documento **nuevo**. No te dice nada de los documentos que ya existen. Para eso hay que mirar los datos:

```sql
SELECT id, cta_label
FROM product_families;
```

Una consulta. Treinta segundos. Habría mostrado cinco etiquetas reales.

Lo mismo pasa con lo que solo existe en un navegador: lo que renderiza un componente depende de props, fallbacks, feature flags y datos. Leer el código te dice qué *puede* renderizar, no qué renderiza hoy.

## Por qué importó más de lo normal

En ese proyecto trabajan varias sesiones de IA en paralelo: una escribe specs, otra implementa, otra verifica. Leen lo que escriben las otras y actúan sobre eso.

Ese es el multiplicador. Si una persona dice algo mal en una reunión, alguien suele preguntar "¿seguro?". Cuando un agente escribe una afirmación segura en una spec, el siguiente agente la toma como un hecho. Actuar sobre la mía habría reemplazado cinco CTAs buenos y específicos por una etiqueta genérica, y la spec habría dicho que ese era el plan.

El arreglo a nivel de proyecto fue agregar una sesión dedicada a verificar. Pero el hábito sigue siendo mío, porque el verificador solo atrapa lo que le piden revisar.

## La regla que sigo ahora

**Antes de afirmar algo sobre el contenido guardado, lo consulto o digo que no está verificado, en la misma frase.**

En la práctica:

- **"El schema tiene X por defecto"** está bien. Es un hecho sobre la configuración.
- **"Los registros muestran X"** necesita una consulta, o se convierte en **"los registros probablemente muestran X (no verificado; se revisa con …)"**.
- **"La página renderiza X"** necesita mirar la página, o una nota explícita de cómo revisarlo.
- **Preguntar antes de correr una revisión no es permiso para adivinar.** Si no puedo correr la consulta, digo qué falta en vez de llenar el hueco con la respuesta más probable.

Parece más lento. No lo es. "No verificado" cuesta dos palabras. Una afirmación equivocada sobre la que otra sesión actúa cuesta una limpieza, y a veces datos que no se recuperan.

## La lección general

La configuración describe lo que *podría* pasar. Los datos describen lo que *pasó*. Confundirlos es fácil porque la configuración está ahí, en el archivo que estás leyendo, y los datos están a una consulta de distancia.

Con agentes en el circuito, el costo de esa confusión sube, porque una frase segura viaja más lejos que una dudosa. Así que prefiero sonar inseguro y tener razón que sonar seguro y estar equivocado.

> **Revisión rápida para tus propias specs:** busca en ellas "muestra", "aparece" o "todos los registros". Para cada una, ¿puedes señalar la consulta o la captura que la respalda?
