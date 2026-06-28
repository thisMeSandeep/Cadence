import type { ReactNode } from 'react'
import { Sparkles, Users, ShieldCheck } from 'lucide-react'

// What the brand panel sells — real product value, not filler. Mirrors the docs'
// positioning: a lightweight, AI-assisted PM tool for small teams.
const HIGHLIGHTS = [
  { icon: Sparkles, text: 'AI task writer, sprint planner, and standup digests' },
  { icon: ShieldCheck, text: 'Risk spotting and dependency conflicts, caught early' },
  { icon: Users, text: 'Built for engineering teams of 2–10' },
] as const

// Split-screen shell shared by sign-in and sign-up: a branded panel on the left
// (large screens) beside the form. On small screens the panel drops away and the
// logo moves inline above the form.
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      {/* Brand panel — deep-purple gradient drawn from the logo. */}
      <div
        className="relative hidden flex-col justify-between overflow-hidden p-10 text-white lg:flex"
        style={{
          background:
            'radial-gradient(120% 120% at 15% 0%, oklch(0.32 0.13 295) 0%, oklch(0.17 0.06 292) 45%, oklch(0.13 0.03 290) 100%)',
        }}
      >
        {/* Soft glow for depth — decorative, no content. */}
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full opacity-40 blur-3xl"
          style={{ background: 'radial-gradient(circle, oklch(0.6 0.2 300) 0%, transparent 70%)' }}
        />

        <div className="relative flex items-center gap-3">
          <img src="/logo.svg" alt="" className="size-9 rounded-lg" />
          <span className="text-lg font-semibold tracking-tight">Cadence</span>
        </div>

        <div className="relative">
          <h2 className="max-w-md text-3xl font-semibold leading-tight tracking-tight">
            Keep your team in rhythm.
          </h2>
          <p className="mt-3 max-w-md text-sm text-white/70">
            Plan sprints, track work, and let AI handle the busywork — so a small team
            ships like a bigger one.
          </p>
          <ul className="mt-8 flex flex-col gap-4">
            {HIGHLIGHTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-white/85">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
                  <Icon className="size-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/40">
          © {new Date().getFullYear()} Cadence
        </p>
      </div>

      {/* Form panel. */}
      <div className="flex flex-col items-center justify-center gap-8 p-6">
        <div className="flex items-center gap-2.5 lg:hidden">
          <img src="/logo.svg" alt="" className="size-8 rounded-lg" />
          <span className="text-lg font-semibold tracking-tight">Cadence</span>
        </div>
        {children}
      </div>
    </div>
  )
}
