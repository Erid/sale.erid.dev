import {
  FolderOpen,
  LayoutDashboard,
  List,
  Package,
  ShoppingBag,
  Tag,
  Users,
  type LucideIcon,
} from "lucide-react"

/** The most used screens, which are tabs on a phone. */
export const MAIN_SCREENS = [
  { href: "/admin", name: "dashboard", icon: LayoutDashboard },
  { href: "/admin/items", name: "items", icon: Package },
  { href: "/admin/customers", name: "customers", icon: Users },
  { href: "/admin/sales", name: "sales", icon: ShoppingBag },
] as const satisfies ScreenShape[]

/** On a phone, these are in the "More" menu. */
export const OTHER_SCREENS = [
  { href: "/admin/lists", name: "lists", icon: List },
  { href: "/admin/categories", name: "categories", icon: FolderOpen },
  { href: "/admin/tags", name: "tags", icon: Tag },
] as const satisfies ScreenShape[]

export type Screen = (typeof MAIN_SCREENS | typeof OTHER_SCREENS)[number]

/** `name` is a key of `admin.nav` in messages/*.json. */
interface ScreenShape {
  href: string
  name: string
  icon: LucideIcon
}

/** An item's own page belongs to Items, but only the dashboard itself is the dashboard. */
export function isCurrent(href: Screen["href"], pathname: string): boolean {
  return href === "/admin" ? pathname === href : pathname.startsWith(href)
}
