"use client";

import { usePathname } from "@/i18n/navigation";

interface PublicHeaderProps {
  children: React.ReactNode;
}

export function PublicHeaderGuard({ children }: PublicHeaderProps) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  if (isAdmin) return null;
  return <>{children}</>;
}
