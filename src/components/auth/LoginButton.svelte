<script lang="ts">
import {
  authErrorStore,
  clearAuthError,
  initAuthState,
  isAuthenticatedStore,
  isLoadingStore,
  loginWithEmail,
  loginWithFacebook,
  loginWithGitHub,
  loginWithGoogle,
  loginWithPasskey,
  oauthLoadingStore,
  signUpWithEmail,
} from '@lib/stores/auth'
import { onMount } from 'svelte'
import '@be-partner-labs/ds/components/alert'
import '@be-partner-labs/ds/components/button'
import '@be-partner-labs/ds/components/input'
import '@be-partner-labs/ds/components/skeleton'

interface Props {
  lang?: 'en' | 'es'
}

type AuthMode = 'menu' | 'login' | 'signup'

interface SocialProviders {
  github: boolean
  google: boolean
  facebook: boolean
}

const translations = {
  en: {
    signIn: 'Sign in',
    signUp: 'Sign up',
    loading: 'Loading…',
    email: 'Email',
    password: 'Password',
    name: 'Name',
    loginButton: 'Log in',
    signUpButton: 'Create account',
    orContinueWith: 'or continue with',
    usePasskey: 'Use passkey',
    noAccount: "Don't have an account?",
    haveAccount: 'Already have an account?',
    back: 'Back',
  },
  es: {
    signIn: 'Iniciar sesión',
    signUp: 'Registrarse',
    loading: 'Cargando…',
    email: 'Correo electrónico',
    password: 'Contraseña',
    name: 'Nombre',
    loginButton: 'Entrar',
    signUpButton: 'Crear cuenta',
    orContinueWith: 'o continúa con',
    usePasskey: 'Usar passkey',
    noAccount: '¿No tienes cuenta?',
    haveAccount: '¿Ya tienes cuenta?',
    back: 'Volver',
  },
}

let { lang = 'en' }: Props = $props()
const uid = $props.id()

let isAuthenticated = $state(false)
let isLoading = $state(true)
let authError = $state<string | null>(null)
let oauthLoading = $state<'github' | 'google' | 'facebook' | null>(null)
let showMenu = $state(false)
let mode = $state<AuthMode>('menu')
let email = $state('')
let password = $state('')
let name = $state('')
let containerRef: HTMLDivElement | null = $state(null)
let providers = $state<SocialProviders>({
  github: false,
  google: false,
  facebook: false,
})

const t = $derived(translations[lang])
const hasSocialProviders = $derived(
  providers.github || providers.google || providers.facebook,
)

onMount(() => {
  initAuthState()

  // Fetch available social providers
  fetch('/api/auth/providers.json')
    .then(res => res.json())
    .then((data: SocialProviders) => (providers = data))
    .catch(() => {}) // Silently fail - social buttons just won't show

  const unsub1 = isAuthenticatedStore.subscribe(v => (isAuthenticated = v))
  const unsub2 = isLoadingStore.subscribe(v => (isLoading = v))
  const unsub3 = authErrorStore.subscribe(v => (authError = v))
  const unsub4 = oauthLoadingStore.subscribe(v => (oauthLoading = v))

  const handleClickOutside = (e: MouseEvent) => {
    if (!containerRef) return
    const target = e.target as Node
    const isOutside = !containerRef.contains(target)
    if (isOutside) {
      showMenu = false
      mode = 'menu'
      clearAuthError()
    }
  }

  document.addEventListener('click', handleClickOutside)

  return () => {
    unsub1()
    unsub2()
    unsub3()
    unsub4()
    document.removeEventListener('click', handleClickOutside)
  }
})

async function handleEmailLogin(e: Event) {
  e.preventDefault()
  const success = await loginWithEmail(email, password)
  if (success) {
    showMenu = false
    mode = 'menu'
  }
}

async function handleEmailSignUp(e: Event) {
  e.preventDefault()
  const success = await signUpWithEmail(email, password, name)
  if (success) {
    showMenu = false
    mode = 'menu'
  }
}

async function handlePasskeyLogin() {
  const success = await loginWithPasskey()
  if (success) {
    showMenu = false
    mode = 'menu'
  }
}

function goBack() {
  mode = 'menu'
  clearAuthError()
}
</script>

{#if isAuthenticated}
  <div class="hidden" aria-hidden="true"></div>
{:else if isLoading}
  <div class="container">
    <span class="loading">{t.loading}</span>
  </div>
{:else}
  <div class="container" bind:this={containerRef}>
    <button
      type="button"
      class="bp-btn bp-btn--sm site-btn--glint signin-trigger"
      onclick={() => (showMenu = !showMenu)}
      aria-expanded={showMenu}
      aria-haspopup="true"
    >
      {t.signIn}
    </button>

    {#if showMenu}
      {#if mode === "menu"}
        <div
          class="menu"
          role="menu"
          onclick={(e) => e.stopPropagation()}
          onkeydown={(e) => {
            if (e.key === "Escape") {
              showMenu = false;
              mode = "menu";
            }
          }}
          tabindex="-1"
        >
          <button
            type="button"
            class="menu-item"
            onclick={() => (mode = "login")}
            role="menuitem"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
            </svg>
            <span>{t.signIn}</span>
          </button>
          <button
            type="button"
            class="menu-item"
            onclick={handlePasskeyLogin}
            role="menuitem"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path
                d="M2 18v3c0 .6.4 1 1 1h4v-3h3v-3h2l1.4-1.4a6.5 6.5 0 1 0-4-4Z"
              />
              <circle cx="16.5" cy="7.5" r=".5" fill="currentColor" />
            </svg>
            <span>{t.usePasskey}</span>
          </button>
          {#if hasSocialProviders}
            <div class="divider"><span>{t.orContinueWith}</span></div>
            {#if providers.github}
              <button
                type="button"
                class="menu-item"
                onclick={loginWithGitHub}
                role="menuitem"
                disabled={oauthLoading !== null}
              >
                {#if oauthLoading === "github"}
                  <span class="bp-spinner" aria-hidden="true"></span>
                {:else}
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"
                    />
                  </svg>
                {/if}
                <span>GitHub</span>
              </button>
            {/if}
            {#if providers.google}
              <button
                type="button"
                class="menu-item"
                onclick={loginWithGoogle}
                role="menuitem"
                disabled={oauthLoading !== null}
              >
                {#if oauthLoading === "google"}
                  <span class="bp-spinner" aria-hidden="true"></span>
                {:else}
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                {/if}
                <span>Google</span>
              </button>
            {/if}
            {#if providers.facebook}
              <button
                type="button"
                class="menu-item"
                onclick={loginWithFacebook}
                role="menuitem"
                disabled={oauthLoading !== null}
              >
                {#if oauthLoading === "facebook"}
                  <span class="bp-spinner" aria-hidden="true"></span>
                {:else}
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"
                    />
                  </svg>
                {/if}
                <span>Facebook</span>
              </button>
            {/if}
          {/if}
        </div>
      {:else if mode === "login"}
        <div
          class="menu"
          role="menu"
          onclick={(e) => e.stopPropagation()}
          onkeydown={(e) => {
            if (e.key === "Escape") {
              showMenu = false;
              mode = "menu";
            }
          }}
          tabindex="-1"
        >
          <form onsubmit={handleEmailLogin} class="form">
            <button type="button" class="back-button" onclick={goBack}>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
              {t.back}
            </button>

            {#if authError}
              <div class="bp-alert bp-alert--error" role="alert">
                <div class="bp-alert__content">
                  <p class="bp-alert__body">{authError}</p>
                </div>
              </div>
            {/if}

            <div class="bp-field">
              <label class="bp-field__label" for={`${uid}-email`}>{t.email}</label>
              <input
                id={`${uid}-email`}
                type="email"
                bind:value={email}
                class="bp-input site-input--line"
                required
                placeholder=" "
                autocomplete="email"
              />
            </div>

            <div class="bp-field">
              <label class="bp-field__label" for={`${uid}-current-password`}>{t.password}</label>
              <input
                id={`${uid}-current-password`}
                type="password"
                bind:value={password}
                class="bp-input site-input--line"
                required
                placeholder=" "
                autocomplete="current-password"
                minlength="8"
              />
            </div>

            <button type="submit" class="bp-btn bp-btn--sm" disabled={isLoading}>
              {isLoading ? t.loading : t.loginButton}
            </button>

            <p class="switch-mode">
              {t.noAccount}
              <button type="button" onclick={() => (mode = "signup")}
                >{t.signUp}</button
              >
            </p>
          </form>
        </div>
      {:else if mode === "signup"}
        <div
          class="menu"
          role="menu"
          onclick={(e) => e.stopPropagation()}
          onkeydown={(e) => {
            if (e.key === "Escape") {
              showMenu = false;
              mode = "menu";
            }
          }}
          tabindex="-1"
        >
          <form onsubmit={handleEmailSignUp} class="form">
            <button type="button" class="back-button" onclick={goBack}>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
              {t.back}
            </button>

            {#if authError}
              <div class="bp-alert bp-alert--error" role="alert">
                <div class="bp-alert__content">
                  <p class="bp-alert__body">{authError}</p>
                </div>
              </div>
            {/if}

            <div class="bp-field">
              <label class="bp-field__label" for={`${uid}-name`}>{t.name}</label>
              <input
                id={`${uid}-name`}
                type="text"
                bind:value={name}
                class="bp-input site-input--line"
                required
                placeholder=" "
                autocomplete="name"
              />
            </div>

            <div class="bp-field">
              <label class="bp-field__label" for={`${uid}-email`}>{t.email}</label>
              <input
                id={`${uid}-email`}
                type="email"
                bind:value={email}
                class="bp-input site-input--line"
                required
                placeholder=" "
                autocomplete="email"
              />
            </div>

            <div class="bp-field">
              <label class="bp-field__label" for={`${uid}-new-password`}>{t.password}</label>
              <input
                id={`${uid}-new-password`}
                type="password"
                bind:value={password}
                class="bp-input site-input--line"
                required
                placeholder=" "
                autocomplete="new-password"
                minlength="8"
              />
            </div>

            <button type="submit" class="bp-btn bp-btn--sm" disabled={isLoading}>
              {isLoading ? t.loading : t.signUpButton}
            </button>

            <p class="switch-mode">
              {t.haveAccount}
              <button type="button" onclick={() => (mode = "login")}
                >{t.signIn}</button
              >
            </p>
          </form>
        </div>
      {/if}
    {/if}
  </div>
{/if}

<style>
  .hidden {
    display: none;
  }

  .container {
    position: relative;
  }

  /* Placeholder while the session loads: muted text on the midnight header */
  .loading {
    min-height: 44px;
    display: inline-flex;
    align-items: center;
    padding: 0 var(--bp-space-2);
    color: var(--site-color-on-dark-muted);
    font-size: 0.875rem;
    line-height: 1;
    pointer-events: none;
  }

  /*
   * "Sign in" trigger lives in the midnight header band: secondary outline
   * button on dark, set only through the DS Level 2 tokens (rule E1).
   */
  .signin-trigger {
    --btn-background: transparent;
    --btn-color: var(--site-color-on-dark);
    --btn-border: 1px solid var(--site-color-line-on-dark-strong);
    --btn-border-radius: var(--bp-radius-md);
    --btn-padding: calc((44px - 1em) / 2 - 1px) 0.875rem;
  }

  .signin-trigger:hover,
  .signin-trigger[aria-expanded='true'] {
    --btn-background: var(--site-color-line-on-dark);
  }

  /* The bronze focus ring is too dark on midnight: use the brass outline */
  .signin-trigger:focus-visible {
    outline: 2px solid var(--site-color-accent-on-dark);
    outline-offset: 2px;
  }

  /* Popover on the page surface: 1px border, no shadow */
  .menu {
    position: absolute;
    top: 100%;
    right: 0;
    margin-top: var(--bp-space-2);
    min-width: 280px;
    background: var(--bp-color-bg-elevated);
    color: var(--bp-color-text);
    border: 1px solid var(--site-color-border-strong);
    border-radius: var(--bp-radius-md);
    padding: var(--bp-space-2);
    z-index: 100;
  }

  .menu-item {
    display: flex;
    align-items: center;
    gap: var(--bp-space-3);
    width: 100%;
    min-height: 44px;
    padding: var(--bp-space-2) var(--bp-space-3);
    background: none;
    border: none;
    border-radius: var(--bp-radius-md);
    font-size: 0.9375rem;
    cursor: pointer;
    color: inherit;
    text-align: left;
    transition: background-color var(--bp-duration-fast) var(--bp-ease);
    --spinner-size: 20px;
    --spinner-arc-color: var(--site-color-accent);
  }

  .menu-item:hover:not(:disabled) {
    background: var(--bp-color-bg-subtle);
  }

  .menu-item:focus-visible {
    outline: none;
    box-shadow: var(--bp-focus-ring);
  }

  .menu-item:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .divider {
    display: flex;
    align-items: center;
    gap: var(--bp-space-3);
    padding: var(--bp-space-2) var(--bp-space-3);
    font-size: 0.8125rem;
    color: var(--bp-color-text-muted);
  }

  .divider::before,
  .divider::after {
    content: "";
    flex: 1;
    height: 1px;
    background: var(--bp-color-border);
  }

  /* Column flex: children (incl. the submit .bp-btn) stretch to full width */
  .form {
    --input-border: 1px solid var(--site-color-border-strong);
    --btn-padding: calc((44px - 1em) / 2) var(--bp-space-4);

    display: flex;
    flex-direction: column;
    gap: var(--bp-space-3);
    padding: var(--bp-space-2);
  }

  .back-button {
    display: flex;
    align-self: flex-start;
    align-items: center;
    gap: var(--bp-space-1);
    min-height: 44px;
    background: none;
    border: none;
    padding: 0;
    font-size: 0.875rem;
    color: var(--bp-color-text-muted);
    cursor: pointer;
  }

  .back-button:hover {
    color: var(--site-color-accent);
  }

  .back-button:focus-visible,
  .switch-mode button:focus-visible {
    outline: none;
    box-shadow: var(--bp-focus-ring);
  }

  .switch-mode {
    font-size: 0.875rem;
    color: var(--bp-color-text-muted);
    margin: 0;
  }

  .switch-mode button {
    min-height: 44px;
    background: none;
    border: none;
    color: var(--site-color-accent);
    cursor: pointer;
    font-size: inherit;
    font-weight: var(--bp-font-weight-medium);
    padding: 0 var(--bp-space-1);
  }

  .switch-mode button:hover {
    text-decoration: underline;
    text-underline-offset: 4px;
  }
</style>
