/**
 * Application-wide constants for consistent configuration.
 */

/** Number of notes displayed per page in paginated views */
export const PAGINATION_SIZE = 6

/** Minimum character length for contact form messages */
export const MESSAGE_MIN_LENGTH = 10

/** Maximum character length for contact form messages */
export const MESSAGE_MAX_LENGTH = 2000

/** Length of self-healing URL codes (consonants only, no dashes) */
export const SELF_HEALING_CODE_LENGTH = 6

/**
 * Lowercase consonants only: the selfheal middleware and the type-a-code
 * shortcut match exactly these, so digits or capitals would never resolve
 */
export const SELF_HEALING_REGEX = /^[b-df-hj-np-tv-z]{6}$/
