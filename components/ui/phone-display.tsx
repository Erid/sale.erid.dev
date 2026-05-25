import {
  defaultCountries,
  guessCountryByPartialPhoneNumber,
} from "react-international-phone"
import { cn } from "@/lib/utils"
import { isoToFlag } from "@/lib/phone-utils"

interface PhoneDisplayProps {
  phone: string
  className?: string
}

function formatNational(phone: string, dialCode: string): string {
  const digits = phone.replace(/\D/g, "")
  const local = digits.startsWith(dialCode) ? digits.slice(dialCode.length) : digits
  // Group in pairs of 4 with dashes: 88887777 → 8888-7777
  return local.replace(/(\d{4})(?=\d)/g, "$1-")
}

function PhoneDisplay({ phone, className }: PhoneDisplayProps) {
  if (!phone) return null

  const { country } = guessCountryByPartialPhoneNumber({
    phone,
    countries: defaultCountries,
  })

  if (!country) {
    return <span className={cn("font-mono text-sm", className)}>{phone}</span>
  }

  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <span className="text-base leading-none" aria-hidden>
        {isoToFlag(country.iso2)}
      </span>
      <span className="font-mono text-sm">
        +{country.dialCode} {formatNational(phone, country.dialCode)}
      </span>
    </span>
  )
}

export { PhoneDisplay }
export type { PhoneDisplayProps }
