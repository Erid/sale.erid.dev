import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { expect } from "storybook/test"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PhoneInput } from "@/components/ui/phone-input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { CURRENCIES } from "@/lib/domain"
import { phoneSchema } from "@/lib/phone-utils"
import { Field } from "./field"

const schema = z.object({
  name: z.string().min(1, "nameRequired"),
  phone: phoneSchema,
  currency: z.enum(CURRENCIES),
  is_public: z.boolean(),
})

/** A form with each kind of control. */
function ExampleForm({ name, phone }: { name: string; phone: string }) {
  const { control, handleSubmit } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name, phone, currency: "CRC", is_public: false },
  })

  return (
    <form onSubmit={handleSubmit(() => {})} className="max-w-sm space-y-4">
      <Field control={control} name="name" label="Name" hint="Buyers see this name.">
        {(field) => <Input {...field} />}
      </Field>
      <Field control={control} name="phone" label="Phone">
        {(field) => <PhoneInput {...field} />}
      </Field>
      <Field control={control} name="currency" label="Currency" className="w-28">
        {({ value, onChange, ...field }) => (
          <Select value={value} onValueChange={onChange}>
            <SelectTrigger {...field}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CURRENCIES.map((currency) => (
                <SelectItem key={currency} value={currency}>
                  {currency}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </Field>
      <Field control={control} name="is_public" label="Public" hint="Anyone can open it." inline>
        {({ value, onChange, ...field }) => (
          <Switch checked={value} onCheckedChange={onChange} {...field} />
        )}
      </Field>
      <Button type="submit">Save</Button>
    </form>
  )
}

const meta = {
  component: ExampleForm,
  args: { name: "Garage", phone: "+50688880000" },
} satisfies Meta<typeof ExampleForm>

export default meta
type Story = StoryObj<typeof meta>

/** Every kind of control has its label and hint. */
export const Controls: Story = {
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByLabelText("Name")).toHaveAccessibleDescription("Buyers see this name.")
    await expect(canvas.getByLabelText("Phone")).toHaveValue("8888-0000")
    await expect(canvas.getByRole("combobox", { name: "Currency" })).toHaveTextContent("CRC")
    const isPublic = canvas.getByRole("switch", { name: "Public" })
    await expect(isPublic).toHaveAccessibleDescription("Anyone can open it.")
    await userEvent.click(canvas.getByText("Public"))
    await expect(isPublic).toBeChecked()
  },
}

/** A problem is read out after the hint, and the first one takes the focus. */
export const Problems: Story = {
  args: { name: "", phone: "" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save" }))
    const name = canvas.getByLabelText("Name")
    await canvas.findByText("Name is required.")
    await expect(name).toHaveAccessibleDescription("Buyers see this name. Name is required.")
    await expect(name).toBeInvalid()
    await expect(name).toHaveFocus()
  },
}

export const InvalidPhone: Story = {
  args: { phone: "" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save" }))
    await canvas.findByText(/^Enter a valid phone number/)
    await expect(canvas.getByLabelText("Phone")).toHaveFocus()
  },
}
