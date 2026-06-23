import { useReducedMotion, type Transition, type Variants } from "motion/react"

// The JS mirror of the motion tokens in styles.css. Motion needs durations in
// seconds and eases as cubic-bezier arrays, so they can't be read from CSS vars
// directly — keep these in sync with the `--duration-*` / `--ease-*` tokens.
export const duration = {
  fast: 0.12,
  base: 0.16,
  slow: 0.24,
  enter: 0.2,
  exit: 0.15,
} as const

export const ease = {
  standard: [0.4, 0, 0.2, 1],
  enter: [0, 0, 0.2, 1],
  exit: [0.4, 0, 1, 1],
  spring: [0.34, 1.56, 0.64, 1],
} as const

// Composed transitions for the common cases. Enter is calmer; exit is faster
// (design guide: things leave quicker than they arrive).
export const transition = {
  enter: { duration: duration.enter, ease: ease.enter },
  exit: { duration: duration.exit, ease: ease.exit },
  standard: { duration: duration.base, ease: ease.standard },
  // Spring only for things that should feel physical: drag, modals, toggles.
  spring: { duration: duration.base, ease: ease.spring },
} satisfies Record<string, Transition>

// Shared variants feature components reuse instead of re-declaring motion inline.
export const fade: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: transition.enter },
  exit: { opacity: 0, transition: transition.exit },
}

// Modal/dialog: scale up on enter, reverse on exit (design guide #14).
export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: { opacity: 1, scale: 1, transition: transition.enter },
  exit: { opacity: 0, scale: 0.96, transition: transition.exit },
}

// Panel: slide in from the right (design guide #13).
export const slideInRight: Variants = {
  hidden: { opacity: 0, x: 24 },
  visible: { opacity: 1, x: 0, transition: transition.enter },
  exit: { opacity: 0, x: 24, transition: transition.exit },
}

// Dropdown/menu: grow from the top edge (design guide #15).
export const dropdown: Variants = {
  hidden: { opacity: 0, scale: 0.98, y: -4 },
  visible: { opacity: 1, scale: 1, y: 0, transition: transition.enter },
  exit: { opacity: 0, scale: 0.98, y: -4, transition: transition.exit },
}

// Collapses every transition in a set to instant. Used when the user prefers
// reduced motion — animations still "happen" so AnimatePresence stays correct,
// they just take no time.
function toInstant(variants: Variants): Variants {
  const out: Variants = {}
  for (const [state, value] of Object.entries(variants)) {
    out[state] =
      typeof value === "object" && value !== null
        ? { ...value, transition: { duration: 0 } }
        : value
  }
  return out
}

// Returns the given variants, or an instant version when the user has asked for
// reduced motion. One hook every animated component routes its variants through.
export function useMotionVariants(variants: Variants): Variants {
  const reduced = useReducedMotion()
  return reduced ? toInstant(variants) : variants
}
