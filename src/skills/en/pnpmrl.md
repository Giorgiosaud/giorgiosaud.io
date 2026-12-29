---
name: pnpm-release-age-quarantine
description: Handle pnpm 11's 24-hour release-age quarantine without silently bypassing it (find the real latest version, catch automatic exclude entries, make deliberate exceptions). Use when `pnpm outdated` seems to miss a published version, when a dependency bump changes `pnpm-workspace.yaml`, or when reviewing `minimumReleaseAgeExclude`.
---

# pnpm 11 release-age quarantine without accidental bypasses

Based on the note "pnpm 11's Release-Age Quarantine: Why `pnpm outdated` Hides
Versions and Forcing One Punches Holes".

## When this fits

- The project uses pnpm 11 or later, where `minimumReleaseAge` defaults to
  `1440` minutes: versions published less than a day ago don't resolve.
- A newer version "goes missing" from `pnpm outdated`.
- A dependency bump added lines to `pnpm-workspace.yaml`, or
  `minimumReleaseAgeExclude` has entries nobody can explain.

The quarantine guards against supply-chain attacks where a malicious version is
published and then yanked within hours. Keep it on.

## Steps

1. **See the real latest.** `pnpm outdated` only reports versions installable
   under the current policy, so ask the registry directly:

   ```bash
   pnpm view <package> version
   pnpm view <package> time --json | tail -5   # publish timestamps
   ```

   If `pnpm view` shows a newer version than `pnpm outdated` and it is less than
   a day old, it is the quarantine, not a stale cache or a broken lockfile.
2. **Wait for routine upgrades.** Don't force a fresh version. Bump again the
   next day.
3. **Check the diff after any bump.** If `pnpm-workspace.yaml` gained
   `minimumReleaseAgeExclude` entries, back off: drop the forced version and
   remove the added entries instead of committing them.
4. **Make exceptions only on purpose.** The real case is a security fix needed
   now. `pnpm audit --fix` adds the minimum patched version to the exclude list.
   Pin the entry to the exact version, say why in the commit message, and remove
   it once the version ages out.
5. **Audit the existing list.**

   ```bash
   grep -A50 minimumReleaseAgeExclude pnpm-workspace.yaml
   ```

   For every entry, find out who added it and why (`git log`).
6. **Clean up accidental entries.** An entry whose version is now days old no
   longer protects or bypasses anything. It is noise that hides the next
   deliberate exception.
7. **Guard it in review.** A "bump dependencies" PR should not touch
   `minimumReleaseAgeExclude`. If it does, ask why.

## Pitfalls

- **Trusting `pnpm outdated` as "latest".** It hides quarantined versions and
  says nothing about it.
- **Forcing with `pnpm up <package>@<version>`.** It works, and pnpm quietly
  writes an exclude entry for every fresh package it let through.
- **Underestimating the blast radius.** A modular SDK publishes all its packages
  together: in the note, one bump produced sixteen bypass entries.
- **Waving through the YAML diff.** It is the only trace of the bypass.
- **Assuming existing entries are deliberate.** In the note, they all came from
  the commit that upgraded to pnpm v11, written automatically.

## Verify

- A routine bump leaves `minimumReleaseAgeExclude` unchanged.
- Every remaining entry is pinned to an exact version and has a known author and
  reason.

## Ask the user before

- Forcing a version that is still in quarantine.
- Running `pnpm audit --fix`, or adding any exclude entry.
- Removing existing exclude entries.
- Reverting changes in `pnpm-workspace.yaml` (it may hold other edits).
- Lowering or disabling `minimumReleaseAge`.
