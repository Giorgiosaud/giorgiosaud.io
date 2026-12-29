---
draft: false
title: "Node 26 and JSON.parse: When try/catch Doesn't Save You"
description: "A critical bug in Node 26's JSON.parse leaves memory corrupted after a malformed document, even when you catch the SyntaxError. What the advisory says, how to find out which of your processes actually run 26, and why upgrading is the only fix."
publishDate: 2026-12-18
cover: ../../../assets/images/node-26-json-parse-try-catch.webp
coverAlt: "A cracked pair of curly braces caught in a safety net, while a drip leaks through the net and corrupts some of the memory blocks below"
selfHealing: ndjsnp
legacySelfHealing:
  - "nd26nd"
lang: en
category: Security
author: 000001-jorge-saud
collections:
  - security
  - backend
tags:
  - nodejs
  - v8
  - security
  - json
  - "2026"
linkedinCopy: |
  Dear notebook haha, nah, let's get to the point: today I want to write about JSON.parse in Node 26. A malformed JSON document can leave its memory corrupted even if you catch it with try/catch.

  Node.js fixed it in 26.15.1. The document has to be deeply nested: it throws a SyntaxError exactly as expected, your catch block runs, the request fails cleanly, and the process keeps going with corrupted memory. Framework body parsers are affected too.

  Node 22 and 24 are fine. Node 26 below 26.15.1 is not, and the only fix is upgrading and restarting.

  When I checked my own projects, the lesson was that the version in package.json is not the version that runs. I wrote up how to find what actually runs, how to make a service refuse to boot on an affected version, and why I'm not offering a workaround.

  Sign in and tell me how you track which Node version each of your services really runs 👇
  https://www.giorgiosaud.io/notebook/nd26nd

  #NodeJS #Security #JavaScript #V8 #DevOps #TryCatchIsNotAShield #UpgradeAndRestart
twitterCopy: |
  Dear notebook haha, nah, let's get to the point: in Node 26, a malformed JSON document can corrupt memory even if you catch it. Upgrade to 26.15.1 and restart. Sign in and comment: https://www.giorgiosaud.io/notebook/nd26nd #NodeJS #TryCatchIsNotAShield
---

Dear notebook haha, nah, let's get to the point: today I want to write about `JSON.parse` in Node 26. When I read the Node.js advisory this week, the line that stopped me was this one: "Catching the error does not help."

Every Node service I've written assumes the opposite. Bad JSON comes in, `JSON.parse` throws, the `catch` turns it into a 400, and life goes on. That assumption is exactly what this bug breaks.

## What the advisory says

On December 17, 2026 the Node.js project published [CVE-2026-143945](https://nodejs.org/en/blog/vulnerability/december-2026-json-parse-vulnerability), rated critical:

- **Affected:** Node.js 26 up to `26.15.0`, and the 27 alphas up to `27.0.0-alpha.0.3.0`.
- **Fixed:** `26.15.1` (the current LTS) and `27.0.0-alpha.0.4.0`.
- **Not affected:** Node.js 22 and 24. The advisory doesn't mention 25.

The bug lives in V8, the engine Node bundles, not in Node's own code. V8 had already fixed it upstream, and 26.15.1 backports that change.

The trigger is a deeply nested, malformed JSON document that the parser rejects. In the advisory's words, the parser in V8 14.6 "leaves internal state in an inconsistent condition. The call throws a `SyntaxError` as expected, but the process continues to run with corrupted memory."

The impact goes from crashing the process to remote code execution. The project reproduced a working exploit against the official 26.15.0 binary. That exploit needed specific conditions, like an endpoint that echoes the parsed JSON back and a direct connection to Node with no reverse proxy. The advisory is explicit that those conditions are not a safety guarantee: apps behind nginx can still be crashed, and other ways to exploit the same corruption may exist.

## Why try/catch doesn't save you

This is the part I think is worth sitting with.

`try/catch` protects your program's logic. It tells you an operation failed and lets you decide what to do next. It says nothing about the state of the runtime underneath you. When the engine itself is left inconsistent, your error handling runs perfectly and reports a clean failure while the damage is already done.

And you probably don't call `JSON.parse` on request bodies yourself. Express, Fastify, Hono and every other framework do it for you in their body parsers. The advisory names that case directly: an app "that relies on a framework's JSON body parser, is still affected."

So the question isn't "do I handle JSON errors well?" It's "which of my processes run Node 26 below 26.15.1?"

## The version in package.json is not the version that runs

My first reflex was to open my blog's `package.json`:

```json
"engines": {
  "node": "24"
}
```

Not affected, done. Except that's not what runs. The site is served from Cloudflare Workers, not Node. CI installs with Bun, but `bunx astro build` can still hand Astro's CLI to whatever Node the runner has, because Astro's bin starts with `#!/usr/bin/env node` and bunx respects that unless you pass `--bun`. The `engines` field describes what I intend, not what executes.

That's the general trap. The Node version that matters is the one inside the running process, and it can come from several places that don't agree with each other: a Docker base image, a `setup-node` step in CI, a platform runtime setting, a developer's local `nvm`. Node 26 is the current LTS, so a floating tag like `node:lts` or `lts/*` can put you on 26 without anyone ever deciding it.

Here's how I'd check, from intent to reality.

**What the repo declares:**

```bash
cat .nvmrc .node-version 2>/dev/null
grep -rnE --exclude-dir=node_modules 'FROM node|node-version|"node":' .
```

**What running containers actually have:**

```bash
docker ps --format '{{.Names}}' | while read -r c; do
  echo "$c: $(docker exec "$c" node --version 2>/dev/null || echo 'no node')"
done
```

**What the process itself reports.** This is the only answer that can't drift. I like logging it at startup:

```js
console.log(`Starting on Node ${process.version}`)
```

## Refusing to boot on an affected version

Upgrading is the fix, but I also want a service to fail loudly if an old image sneaks back in through a rollback or a stale cache. A small guard at the top of the entry point does it:

```js
// guard-node-version.mjs
const [major, minor, patch] = process.versions.node.split('.').map(Number)

const affected =
  major === 26 && (minor < 15 || (minor === 15 && patch < 1))

if (affected) {
  console.error(
    `Node ${process.version} is affected by CVE-2026-143945. Upgrade to 26.15.1 or later.`,
  )
  process.exit(1)
}
```

```js
// server.mjs
import './guard-node-version.mjs'
// ...the rest of your app
```

It only covers the 26 line. If you run the 27 alphas, move them to `27.0.0-alpha.0.4.0` too.

A crash on boot is a much better failure than a process quietly running with a parser bug that someone else gets to trigger.

## Upgrading, for real

The advisory's steps are short: check `node --version`, upgrade anything on 26 below 26.15.1, and restart every Node process afterwards. That last part is easy to miss. Installing the new version doesn't fix a process that started before you installed it, and a container built from an old base image keeps the old binary until you rebuild it.

```dockerfile
# Pin the patched version instead of a floating tag
FROM node:26.15.1-slim
```

Then rebuild, redeploy, and run the container check above again to confirm.

## What about a workaround?

I was tempted to write a pre-check that rejects deeply nested JSON before it reaches `JSON.parse`. I'm not including one. The advisory says plainly that "Upgrading is the only fix", and a nesting check would be my guess about the trigger, not something the Node team recommends. Putting nginx in front doesn't count either: it blocked the one exploit they received, not the bug.

## What I didn't verify

I didn't reproduce the bug, and I'm not going to try. Everything about the trigger and the impact comes from the advisory.

I also didn't check which Node version GitHub's runner has when my build calls `bunx astro build`. It's a build step, not a server taking requests, but it's on my list.

The advisory only covers Node.js. Deno and Cloudflare's runtime also embed V8, and I don't know whether the V8 versions they ship carry the same bug. If you run on them, check their own announcements instead of assuming either way. Bun uses JavaScriptCore rather than V8, so this specific bug isn't Bun's.

Credit where due: the advisory thanks Tyler Nighswander, working with Claude and Anthropic Research, for the report, and the V8 team for the fix.

> **Quick check for today:** for every service you run, can you say which Node version the live process reports, not which one the repo asks for?
