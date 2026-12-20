---
draft: true
title: "Payload: cada colección nueva necesita su columna en payload_locked_documents_rels"
description: "Escribí a mano una migración de Payload para una colección nueva y se rompió todo el admin con un error que apuntaba a otro lado. Faltaba una columna en payload_locked_documents_rels. Por qué existe, cómo se ve el error y cómo no volver a caer."
publishDate: 2026-12-20
cover: ../../../assets/images/payload-locked-documents-rels.webp
coverAlt: "Un panel ancho de ranuras con candado, una por colección, donde falta una sola ranura nueva y su ausencia agrieta todo el panel"
selfHealing: pyldlc
lang: es
category: Backend
author: 000001-jorge-saud
collections:
  - backend
  - migration
tags:
  - payload
  - postgres
  - migraciones
  - cms
  - "2026"
linkedinCopy: |
  Querido notebook jajaja, naaaa vamos al grano, hoy quiero escribir de la migración de Payload que rompió todo el admin por una columna que yo no sabía que existía.

  Convertí un campo de texto libre en una colección real con una relación, y escribí la migración a mano porque necesitaba controlar los datos. La migración corrió limpia. Después falló cada pantalla del admin, no solo la nueva, con un error SQL sobre payload_locked_documents.

  La causa: el bloqueo de documentos de Payload es polimórfico entre todas las colecciones, así que payload_locked_documents_rels necesita una columna por colección. El generador de migraciones de Payload la agrega solo. Una migración escrita a mano no, salvo que lo sepas.

  Cuento cómo se ve el error, las tres líneas de SQL que lo arreglan y cómo escribo ahora las migraciones a mano sin perder la ayuda del generador.

  Inicia sesión y cuéntame qué tabla del framework te mordió la primera vez que escribiste una migración a mano 👇
  https://giorgiosaud.io/es/cuaderno/pyldlc

  #PayloadCMS #Postgres #Migraciones #Backend #DesarrolloWeb #UnaColumnaTodoElAdmin #QueLaEscribaElGenerador
twitterCopy: |
  Querido notebook jajaja, naaaa vamos al grano: una colección nueva en Payload necesita su columna en payload_locked_documents_rels. Migración a mano sin la columna = todo el admin caído: https://giorgiosaud.io/es/cuaderno/pyldlc #PayloadCMS #UnaColumnaTodoElAdmin
---

Querido notebook jajaja, naaaa vamos al grano, hoy quiero escribir de la migración de Payload que rompió todo el admin por una columna que yo no sabía que existía.

## El cambio

En el proyecto de un cliente, algunos registros tenían sus tags como un array de texto libre. Cada editor los escribía distinto, así que filtrar por tag era adivinar. El arreglo era el obvio: una colección `tags` de verdad y un campo `relationship` con `hasMany: true`.

Payload puede generar la migración para eso. Yo la escribí a mano, porque quería controlar las tablas viejas y los datos que tenían.

La migración corrió limpia. La colección nueva apareció en la barra lateral. Después abrí otra colección, una que no había tocado, y el admin falló. La siguiente también. Todas las pantallas del admin estaban caídas.

## El error apuntaba a otro lado

El primer error no tenía nada que ver con tags. Era un error SQL, que venía de las consultas de Payload, sobre una tabla llamada `payload_locked_documents`.

Yo no había tocado esa tabla. Ni sabía para qué servía. Así que mi primer instinto fue buscar algo que se hubiera roto al mismo tiempo, y eso me costó un rato.

## Qué es `payload_locked_documents_rels`

Payload tiene bloqueo de documentos: cuando alguien está editando un documento, los demás ven que está bloqueado. Ese bloqueo puede apuntar a un documento de **cualquier** colección, así que Payload lo guarda como una relación polimórfica. En Postgres eso es una tabla `payload_locked_documents_rels` con **una columna por colección**, cada una con una foreign key a la tabla de esa colección.

Payload consulta esa tabla desde todas las pantallas del admin. Si una colección existe en la configuración pero su columna no existe en la tabla, la consulta falla, y falla en todas partes, no solo en la colección nueva.

Cuando usas el generador de migraciones de Payload, agrega esa columna por ti. Cuando escribes la migración a mano, tienes que saber que existe.

## El arreglo

Tres sentencias en el `up` de la migración, para una colección con el slug `tags`. Esta es la forma que produce el generador en Postgres:

```sql
ALTER TABLE "payload_locked_documents_rels"
  ADD COLUMN "tags_id" integer;

ALTER TABLE "payload_locked_documents_rels"
  ADD CONSTRAINT "payload_locked_documents_rels_tags_fk"
  FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id")
  ON DELETE cascade ON UPDATE no action;

CREATE INDEX "payload_locked_documents_rels_tags_id_idx"
  ON "payload_locked_documents_rels" USING btree ("tags_id");
```

Y lo inverso en `down`: borrar el índice, la constraint y la columna. Con eso, el admin volvió.

Fíjate que el nombre de la columna sigue el slug de la colección. Si después cambias el slug, por ejemplo de `tags` a algo más específico, esa columna, su constraint y su índice también hay que renombrarlos.

## Cómo escribo ahora las migraciones a mano

Sigo escribiendo migraciones a mano cuando necesito controlar los datos. Pero ya no empiezo desde un archivo en blanco:

1. **Dejo que el generador escriba el primer borrador.** Corro `payload migrate:create` con el cambio de configuración ya hecho, aunque después lo reescriba.
2. **Lo comparo con lo que había planeado.** Todo lo que el generador agregó y yo no esperaba, como la columna en `payload_locked_documents_rels`, probablemente es algo que el framework necesita.
3. **Después edito a mano la parte de los datos.** Mantengo las sentencias de schema del generador y cambio solo lo que no puede saber, como mover o borrar datos viejos.
4. **Pruebo contra una copia de los datos de producción**, no solo contra el seed. La mía corrió limpia en los dos, pero la copia es la que te dice si la parte de datos está bien.

## La lección general

Los frameworks mantienen tablas que nunca pediste, y las mantienen sincronizadas por ti, mientras los dejes generar la migración. En el momento en que escribes una a mano, ese trabajo pasa a ser tuyo, lo sepas o no.

Y cuando un error apunta a una tabla que nunca tocaste, probablemente la tabla no es el problema. Te está avisando de algo que esperaba encontrar.

> **Revisión rápida si usas Payload sobre Postgres:** compara las columnas de `payload_locked_documents_rels` con los slugs de tus colecciones. Cada colección debería tener su columna `<slug>_id`.
