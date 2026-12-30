import { z } from "zod"
import { phoneSchema } from "@/lib/phone-utils"

// Messages are keys of `validation` in messages/*.json. FormMessage translates them.
export const customerSchema = z.object({
  name: z.string().trim().min(1, "nameRequired").max(200, "nameTooLong"),
  phone: phoneSchema,
  notes: z.string().trim().max(1000, "notesTooLong"),
})

export type CustomerInput = z.infer<typeof customerSchema>
