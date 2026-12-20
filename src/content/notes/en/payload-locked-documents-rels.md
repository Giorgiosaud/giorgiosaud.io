---
draft: true
title: "Payload: Every New Collection Needs Its Column in payload_locked_documents_rels"
description: "I hand-wrote a Payload migration for a new collection, and the whole admin broke with an error that pointed somewhere else. The missing piece was one column in payload_locked_documents_rels. Why it exists, what the error looks like, and how to never hit it."
publishDate: 2026-12-20
cover: ../../../assets/images/payload-locked-documents-rels.webp
coverAlt: "A wide panel of lock slots, one per collection, where a single new slot is missing and its absence sends cracks across the whole panel"
selfHealing: pyldlc
lang: en
category: Backend
author: 000001-jorge-saud
collections:
  - backend
  - migration
tags:
  - payload
  - postgres
  - migrations
  - cms
  - "2026"
linkedinCopy: |
  Dear notebook haha, nah, let's get to the point: today I want to write about the Payload migration that broke the whole admin for a column I didn't know existed.

  I turned a free-text field into a real collection with a relationship, and I wrote the migration by hand because I needed control over the data. The migration ran clean. Then every admin screen failed, not just the new one, with an SQL error about payload_locked_documents.

  The cause: Payload's document locking is polymorphic across every collection, so payload_locked_documents_rels needs one column per collection. Payload's migration generator adds it for you. A hand-written migration doesn't, unless you know.

  I wrote up what the error looks like, the three lines of SQL that fix it, and how I write custom migrations now without losing the generator's help.

  Sign in and tell me which framework table bit you the first time you wrote a migration by hand 👇
  https://giorgiosaud.io/notebook/pyldlc

  #PayloadCMS #Postgres #Migrations #Backend #WebDev #OneColumnWholeAdmin #LetTheGeneratorWriteIt
twitterCopy: |
  Dear notebook haha, nah, let's get to the point: a new Payload collection needs a column in payload_locked_documents_rels. Hand-written migration + no column = whole admin down: https://giorgiosaud.io/notebook/pyldlc #PayloadCMS #OneColumnWholeAdmin
---

Dear notebook haha, nah, let's get to the point: today I want to write about the Payload migration that broke the whole admin for a column I didn't know existed.

## The change

On a client project, some records had their tags as a free-text array. Every editor wrote them differently, so filtering by tag was a guessing game. The fix was the obvious one: a real `tags` collection and a `relationship` field with `hasMany: true`.

Payload can generate the migration for that. I wrote it by hand instead, because I wanted control over the old tables and the data in them.

The migration ran clean. The new collection showed up in the sidebar. Then I opened a different collection, one I hadn't touched, and the admin failed. So did the next one. Every screen in the admin was down.

## The error pointed somewhere else

The first error wasn't about tags at all. It was an SQL error, coming through Payload's queries, on a table called `payload_locked_documents`.

I hadn't touched that table. I didn't even know what it was for. So my first instinct was to look for something unrelated that had broken at the same time, which cost me a while.

## What `payload_locked_documents_rels` is

Payload has document locking: when someone is editing a document, others see it's locked. That lock can point at a document in **any** collection, so Payload stores it as a polymorphic relationship. On Postgres that means a `payload_locked_documents_rels` table with **one column per collection**, each one a foreign key to that collection's table.

Payload queries that table from every admin screen. If a collection exists in the config but its column doesn't exist in the table, the query fails, and it fails everywhere, not just on the new collection.

When you use Payload's migration generator, it adds that column for you. When you write the migration by hand, you have to know it's there.

## The fix

Three statements in the migration's `up`, for a collection with the slug `tags`. This is the shape the generator produces on Postgres:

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

And the reverse in `down`: drop the index, the constraint and the column. With that in place, the admin came back.

Note the column name follows the collection's slug. If you later rename the slug, say from `tags` to something more specific, that column, its constraint and its index have to be renamed too.

## How I write custom migrations now

I still write migrations by hand when I need control over the data. But I don't start from a blank file anymore:

1. **Let the generator write the first draft.** Run `payload migrate:create` with the config change in place, even if you're going to rewrite it.
2. **Diff it against what you planned.** Anything the generator added that you didn't expect, like the `payload_locked_documents_rels` column, is probably something the framework needs.
3. **Then edit the data parts by hand.** Keep the generator's schema statements, change only what it can't know, like how to move or drop old data.
4. **Test against a copy of production data**, not only the seed. Mine ran clean on both, but the copy is what tells you the data parts are right.

## The general lesson

Frameworks keep tables you never asked for, and they keep them in sync for you, as long as you let them generate the migration. The moment you write one by hand, you take that job over, whether you know it or not.

And when an error points at a table you never touched, the table probably isn't the problem. It's telling you about something it expected to find.

> **Quick check if you use Payload on Postgres:** compare the columns in `payload_locked_documents_rels` with your collection slugs. Every collection should have its `<slug>_id` column.
