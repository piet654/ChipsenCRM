import Link from "next/link";
import { LogoLight, LogoDark } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-white dark:bg-slate-950 px-8">
      <div className="max-w-md w-full text-center">
        <div className="flex justify-center mb-6">
          <span className="dark:hidden"><LogoLight height={36} /></span>
          <span className="hidden dark:block"><LogoDark height={36} /></span>
        </div>
        <p className="text-6xl font-bold text-slate-200 dark:text-slate-700 mb-2">404</p>
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">Page not found</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          The page you&apos;re looking for doesn&apos;t exist or may have moved.
        </p>
        <Link
          href="/"
          className="inline-block px-5 py-2.5 rounded-xl bg-emerald-500 text-white font-medium hover:bg-emerald-600 transition"
        >
          Go to dashboard
        </Link>
      </div>
    </main>
  );
}
