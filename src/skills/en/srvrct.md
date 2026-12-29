---
name: astro-server-actions-forms
description: Build validated, type-safe forms in Astro with server actions, with Zod input validation, error mapping and a honeypot against bots. Use when adding a contact or signup form to an Astro site, replacing a custom API endpoint or third-party form service, or when a form needs server-side validation and secrets.
---

# Astro forms with server actions

Based on the note "Server Actions in Astro: Forms Done Right". The note builds a
contact form that sends email with Resend; the same pattern works for other
server-side handlers. The note refers to Astro 5 for `astro:env/server`.

## When this fits

- A form needs server-side validation or uses a secret (an API key).
- You want to avoid a separate API endpoint, a third-party form service or a
  client-side `fetch` as the only way to submit.
- The form should work without JavaScript.

## Steps

1. **Declare env vars.** In `astro.config.mjs`, add each variable to
   `env.schema` with `envField.string`: `context: "server"`, and
   `access: "secret"` for keys or `access: "public"` (with a `default` if it
   makes sense) for non-secrets. Import them from `astro:env/server`.
2. **Define the action.** Create a file in `src/actions/` with `defineAction`
   from `astro:actions`:

   ```ts
   export const sendEmail = defineAction({
     accept: "form",
     input: z.object({
       name: z.string(),
       email: z.string().email(),
       message: z.string().min(10).max(500),
       botcheck: z.string().optional(), // honeypot
     }),
     handler: async (input) => {
       if (input.botcheck) return { success: true };
       // real submission here
     },
   });
   ```

   `accept: "form"` takes the FormData of an HTML form, and `input` is
   validated before the handler runs. If the handler builds email HTML from
   the input, escape it first (`&`, `<`, `>`, `"`, `'`): never interpolate user
   input into HTML as is. Don't put `.max(0)` on `botcheck`: a filled field
   would fail validation and tell the bot it was caught.
3. **Map errors.** Throw `ActionError` with a user-friendly message:
   `BAD_REQUEST` for invalid content, `TOO_MANY_REQUESTS` for rate limits,
   `INTERNAL_SERVER_ERROR` as the fallback. Wrap the call in `try/catch`,
   rethrow existing `ActionError`s and wrap everything else.
4. **Export it.** Add the action to the `server` object in
   `src/actions/index.ts`.
5. **Build the page.** Set `export const prerender = false`, read the result
   with `Astro.getActionResult(actions.sendEmail)`, show success and error
   states, and write a plain `<form method="POST" action={actions.sendEmail}>`.
6. **Add the honeypot field.** An extra text input named `botcheck`, moved off
   screen (`position: absolute; left: -9999px`), with `tabindex="-1"` and
   `autocomplete="off"`.
7. **Enhance (optional).** Intercept `submit` and send the `FormData` with
   `fetch` to `form.action`. Keep the no-JavaScript path working.

## Pitfalls

- **Forgetting `prerender = false`.** The page is generated statically and
  cannot handle the submission.
- **Forgetting the export** in `src/actions/index.ts`: every action must be
  listed there.
- **Constraining the honeypot in the schema** (for example `.max(0)`): input is
  validated before the handler, so a filled field returns a validation error and
  the silent rejection never runs. Accept any string and check it in the handler.
- **Telling bots they were caught.** Return a normal success response.
- **Swallowing your own errors.** Without the `instanceof ActionError` check, the
  `catch` turns specific codes into the generic one.
- **Reading secrets outside server code.** Keep them server-only so they never
  reach the client.

## Verify

- A valid submission succeeds and shows the success message.
- A message shorter than 10 or longer than 500 characters, or a bad email, is
  rejected.
- A submission with `botcheck` filled returns success and sends nothing.
- The form still submits with JavaScript disabled.

## Ask the user before

- Sending real test emails through the email provider.
- Setting or changing secrets in the hosting environment.
- Switching a static page to server rendering (`prerender = false`).
- Replacing an existing form endpoint or form service.
