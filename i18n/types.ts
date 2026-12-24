import type en from "../messages/en.json"
import type es from "../messages/es.json"
import type { routing } from "./routing"

/** Lets TypeScript check languages and the names of messages wherever next-intl uses them. */
declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof routing.locales)[number]
    Messages: typeof en
  }
}

/** An error here means that one language has a message the other lacks. */
export type SameMessages = [Same<typeof en, typeof es>, Same<typeof es, typeof en>]
type Same<A extends B, B> = A
