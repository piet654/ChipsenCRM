import Link from "next/link";
import LoginForm from "@/components/auth/LoginForm";
import { LogoHeader } from "@/components/Logo";

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6">
      <div className="w-full max-w-md">

        {/* Logo — centred above the card with generous spacing */}
        <div className="flex justify-center mb-10">
          <LogoHeader />
        </div>

        <div className="bg-white rounded-3xl shadow-2xl p-8">
          <h2 className="text-xl font-bold text-slate-900 mb-6">Sign In</h2>

          <LoginForm />

          <div className="mt-6 space-y-2 text-center text-sm text-slate-500">
            <p>
              Don&apos;t have an account?{" "}
              <Link href="/register" className="text-teal-600 font-medium hover:underline">
                Register
              </Link>
            </p>
            <p>
              <Link href="/forgot-password" className="text-slate-400 hover:underline">
                Forgot password?
              </Link>
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
