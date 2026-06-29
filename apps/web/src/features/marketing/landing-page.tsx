import { Link } from '@tanstack/react-router'
import { Button } from '../../components/ui/button'

// A deliberately minimal public landing for `/`. Placeholder until a fuller
// marketing page is designed — one hero section with the brand and the two
// entry points into the app.
export function LandingPage() {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="flex h-16 items-center justify-between px-6">
        <div className="flex items-center gap-2.5">
          <img src="/logo.svg" alt="" className="size-8 rounded-lg" />
          <span className="text-lg font-semibold tracking-tight">Cadence</span>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link to="/login">Sign in</Link>
        </Button>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
          Keep your team in rhythm.
        </h1>
        <p className="mt-4 max-w-md text-balance text-muted-foreground">
          A lightweight, AI-assisted project manager for small engineering teams.
          Plan sprints, track work, and let AI handle the busywork.
        </p>
        <div className="mt-8 flex items-center gap-3">
          <Button asChild>
            <Link to="/signup">Get started</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/login">Sign in</Link>
          </Button>
        </div>
      </main>
    </div>
  )
}
