"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { isAuthRetryableFetchError } from "@supabase/supabase-js"
import { useTranslations } from "next-intl"
import { useForm } from "react-hook-form"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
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

  return (
    <Form {...form}>
      {/* If the browser submits this before the page is ready, "post" keeps the password out of
          the address, the history and the server's logs. */}
      <form method="post" onSubmit={form.handleSubmit(signIn)} className="space-y-4">
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("email")}</FormLabel>
              <FormControl>
                <Input type="email" autoComplete="email" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("password")}</FormLabel>
              <FormControl>
                <Input type="password" autoComplete="current-password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {problem && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {t(problem)}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? t("submitting") : t("submit")}
        </Button>
      </form>
    </Form>
  )
}
