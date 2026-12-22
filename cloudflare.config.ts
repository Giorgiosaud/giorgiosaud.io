import { bindings, defineConfig } from "cf/config";

// Worker config (replaces wrangler.jsonc). Secret values live in Worker secrets in production;
// local and CI builds read them from .dev.vars (gitignored) for the prerender step.
export default defineConfig({
	worker: {
		name: "giorgiosaud-io",
		compatibilityDate: "2026-10-01",
		compatibilityFlags: [
			"nodejs_compat",
		],
		observability: {
			enabled: true,
		},
		assets: {
			htmlHandling: "drop-trailing-slash",
		},
		domains: [
			"giorgiosaud.io",
			"www.giorgiosaud.io",
		],
		env: {
			RESEND_TO_EMAIL: bindings.text("jorgelsaud@gmail.com"),
			RESEND_FROM_EMAIL: bindings.text("noreply@notebook.giorgiosaud.io"),
			RESEND_FROM_NAME: bindings.text("Giorgio Notebook"),
			VAPID_SUBJECT: bindings.text("mailto:jorgelsaud@gmail.com"),
			BETTER_AUTH_SECRET: bindings.secret(),
			GITHUB_CLIENT_ID: bindings.secret(),
			GITHUB_CLIENT_SECRET: bindings.secret(),
			NOTIFY_SECRET: bindings.secret(),
			POSTGRES_URL: bindings.secret(),
			RESEND_API_KEY: bindings.secret(),
			TURNSTILE_SECRET_KEY: bindings.secret(),
			VAPID_PRIVATE_KEY: bindings.secret(),
			SESSION: bindings.kv({
				id: "20599dfe10784d6e8cced5911a51253c",
			}),
		},
	},
});
