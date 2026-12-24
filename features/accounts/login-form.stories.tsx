import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { AuthError, AuthRetryableFetchError } from "@supabase/supabase-js"
import { expect, mocked } from "storybook/test"
import { createClient } from "@/lib/supabase/client"
import { LoginForm } from "./login-form"

const meta = {
  component: LoginForm,
} satisfies Meta<typeof LoginForm>

export default meta
type Story = StoryObj<typeof meta>

export const FieldErrors: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Sign In" }))
    await expect(await canvas.findByText("Enter a valid email address.")).toBeVisible()
    await expect(canvas.getByLabelText("Email")).toHaveFocus()
  },
}

export const WrongPassword: Story = {
  beforeEach: () => refuseWith(new AuthError("Invalid login credentials", 400)),
  play: async (context) => {
    await signIn(context)
    await expect(await context.canvas.findByRole("alert")).toHaveTextContent("Invalid email")
  },
}

/** A lost connection isn't blamed on the password (ACCOUNTS-1). */
export const Unreachable: Story = {
  beforeEach: () => refuseWith(new AuthRetryableFetchError("Failed to fetch", 0)),
  play: async (context) => {
    await signIn(context)
    await expect(await context.canvas.findByRole("alert")).toHaveTextContent("Couldn't reach")
  },
}

function refuseWith(error: AuthError) {
  const auth = { signInWithPassword: async () => ({ error }) }
  mocked(createClient, { partial: true }).mockReturnValue({ auth } as never)
}

async function signIn({ canvas, userEvent }: Parameters<NonNullable<Story["play"]>>[0]) {
  await userEvent.type(canvas.getByLabelText("Email"), "seller@example.com")
  await userEvent.type(canvas.getByLabelText("Password"), "wrong")
  await userEvent.click(canvas.getByRole("button", { name: "Sign In" }))
}
