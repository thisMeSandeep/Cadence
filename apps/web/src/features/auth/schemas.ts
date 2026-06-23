import { z } from 'zod'

// Client-side form validation. Better Auth owns the authoritative server-side
// rules, so there's no shared schema to reuse here — these just give immediate
// feedback before the request. Keep the password floor in step with the API.
export const signInSchema = z.object({
  email: z.email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
})
export type SignInValues = z.infer<typeof signInSchema>

export const signUpSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})
export type SignUpValues = z.infer<typeof signUpSchema>
