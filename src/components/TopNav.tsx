"use client";

import { usePathname } from "next/navigation";
import NavActions from "./NavActions";

export default function TopNav() {
  const pathname = usePathname();

  // Settings and Team pages render their own header with NavActions
  if (pathname === "/settings" || pathname === "/team") return null;

  return (
    <header className="h-14 flex-shrink-0 flex items-center justify-end px-6 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-950">
      <NavActions />
    </header>
  );
}
