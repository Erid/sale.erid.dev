"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { isAuthRetryableFetchError } from "@supabase/supabase-js"
import { useTranslations } from "next-intl"
import { useForm } from "react-hook-form"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/field"
import { Input } from "@/components/ui/input"
import { useRouter } from "@/i18n/navigation"
import { createClient } from "@/lib/supabase/client"
import { loginSchema, type LoginInput } from "./schema"

export function LoginForm() {
  const t = useTranslations("admin.signIn")
  const router = useRouter()
  const [problem, setProblem] = useState<"error" | "unreachable" | null>(null)
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  })

  async function signIn(values: LoginInput) {
    setProblem(null)
    const { error } = await createClient().auth.signInWithPassword(values)
    if (error) setProblem(isAuthRetryableFetchError(error) ? "unreachable" : "error")
    else router.replace("/admin")
  }

  // If the browser submits this before the page is ready, "post" keeps the password out of the
  // address, the history and the server's logs.
  return (
    <form method="post" onSubmit={form.handleSubmit(signIn)} className="space-y-4">
      <Field control={form.control} name="email" label={t("email")}>
        {(field) => <Input type="email" autoComplete="email" {...field} />}
      </Field>
      <Field control={form.control} name="password" label={t("password")}>
        {(field) => <Input type="password" autoComplete="current-password" {...field} />}
      </Field>
      {problem && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {t(problem)}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? t("submitting") : t("submit")}
      </Button>
    </form>
  )
}
