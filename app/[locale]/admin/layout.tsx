/** Surrounds the sign-in page and every seller screen. The menu is in (protected)/layout.tsx. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <main className="flex-1">{children}</main>
}
