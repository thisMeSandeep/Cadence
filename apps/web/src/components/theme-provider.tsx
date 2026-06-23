import { ThemeProvider as NextThemesProvider } from "next-themes"
import type { ComponentProps } from "react"

// App-wide theming via next-themes (class strategy). Light/dark/system work
// against the tokens in styles.css today; the named themes (ocean/rose/slate)
// land in Step 3 once their token sets exist — add them to `themes` then.
export function ThemeProvider({ children, ...props }: ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      {...props}
    >
      {children}
    </NextThemesProvider>
  )
}
