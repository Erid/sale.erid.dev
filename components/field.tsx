"use client"

import { useId } from "react"
import { useTranslations, type Messages } from "next-intl"
import {
  useController,
  type Control,
  type ControllerRenderProps,
  type FieldPath,
  type FieldValues,
} from "react-hook-form"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

interface FieldProps<TValues extends FieldValues, TName extends FieldPath<TValues>> {
  control: Control<TValues>
  name: TName
  label: string
  /** Explains what to enter. */
  hint?: string
  /** Puts the control beside the label, as suits a switch. */
  inline?: boolean
  className?: string
  /** Renders the control. It spreads what it receives on the element the label is for. */
  children: (field: ControllerRenderProps<TValues, TName> & ConnectedProps) => React.ReactNode
}

/** What connects a control to its label, hint and error message. */
interface ConnectedProps {
  id: string
  "aria-describedby": string | undefined
  "aria-invalid": boolean
}

/** One field of a form: its label, control, hint and error message. */
export function Field<TValues extends FieldValues, TName extends FieldPath<TValues>>({
  control,
  name,
  label,
  hint,
  inline,
  className,
  children,
}: FieldProps<TValues, TName>) {
  const id = useId()
  const hintId = `${id}-hint`
  const messageId = `${id}-message`
  const { field, fieldState } = useController({ control, name })
  const message = useErrorMessage(fieldState.error?.message)

  const input = children({
    ...field,
    id,
    "aria-describedby": cn(hint && hintId, message && messageId) || undefined,
    "aria-invalid": fieldState.invalid,
  })
  const labelText = (
    <Label
      htmlFor={id}
      className={cn(inline && "text-base", fieldState.invalid && "text-destructive")}
    >
      {label}
    </Label>
  )
  const help = (
    <>
      {hint && (
        <p id={hintId} className="text-[0.8rem] text-muted-foreground">
          {hint}
        </p>
      )}
      {message && (
        <p id={messageId} className="text-[0.8rem] font-medium text-destructive">
          {message}
        </p>
      )}
    </>
  )

  if (inline) {
    return (
      <div
        className={cn("flex items-center justify-between gap-4 rounded-lg border p-4", className)}
      >
        <div className="space-y-0.5">
          {labelText}
          {help}
        </div>
        {input}
      </div>
    )
  }

  return (
    <div className={cn("space-y-2", className)}>
      {labelText}
      {input}
      {help}
    </div>
  )
}

/** Schemas report keys of `validation`. Errors set by a screen are already translated. */
function useErrorMessage(message = "") {
  const t = useTranslations("validation")
  const key = message as keyof Messages["validation"]
  return message && t.has(key) ? t(key) : message
}
