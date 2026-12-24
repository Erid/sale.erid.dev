import { z } from "zod"

// Messages are keys of `validation` in messages/*.json. FormMessage translates them.

export const loginSchema = z.object({
  email: z.string().email("emailInvalid"),
  password: z.string().min(1, "passwordRequired"),
})

export type LoginInput = z.infer<typeof loginSchema>
