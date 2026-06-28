import type { ReactNode } from 'react'
import { Sparkles, Users, ShieldCheck } from 'lucide-react'
import ringImage from '../../assets/design/cadence-ring.webp'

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
      {/* Brand panel — deep-purple gradient drawn from the logo, with the ring render
          anchored lower-right. */}
      <div
        className="relative hidden flex-col overflow-hidden p-10 text-white lg:flex"
        style={{
          background:
            'radial-gradient(140% 120% at 8% 0%, oklch(0.35 0.14 296) 0%, oklch(0.19 0.07 292) 44%, oklch(0.12 0.03 290) 100%)',
        }}
      >
        {/* Glow behind the ring so it lifts off the gradient. Decorative. */}
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-32 -right-24 size-[34rem] rounded-full opacity-55 blur-3xl"
          style={{ background: 'radial-gradient(circle, oklch(0.62 0.22 300) 0%, transparent 65%)' }}
        />
        {/* The ring render: lower-right, bleeding past the edge but clearly visible. */}
        <img
          src={ringImage}
          alt=""
          aria-hidden
          className="pointer-events-none absolute -bottom-12 -right-16 w-[96%] max-w-2xl select-none drop-shadow-2xl"
        />

        {/* Foreground content sits above the artwork. */}
        <div className="relative flex items-center gap-3">
          <img
            src="/logo.svg"
            alt=""
            className="size-9 rounded-lg ring-1 ring-white/15"
          />
          <span className="text-lg font-semibold tracking-tight">Cadence</span>
        </div>

        <div className="relative mt-16 max-w-md">
          <h2 className="text-[2rem] font-semibold leading-[1.12] tracking-tight">
            Keep your team in rhythm.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-white/70">
            Plan sprints, track work, and let AI handle the busywork — so a small team
            ships like a bigger one.
          </p>
          <ul className="mt-9 flex flex-col gap-4">
            {HIGHLIGHTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-white/85">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/10">
                  <Icon className="size-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative mt-auto text-xs text-white/40">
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
