import Link from "next/link";

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">

        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white">Chipsen EstatFlow</h1>
          <p className="text-slate-400 mt-2">AI-powered real estate CRM</p>
        </div>

        <div className="bg-white rounded-3xl shadow-xl p-8 text-center">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">✉️</span>
          </div>

          <h2 className="text-xl font-bold text-slate-900 mb-2">Check your email</h2>
          <p className="text-slate-500 text-sm mb-6">
            We sent a verification link to your email address. Click it to activate your account.
          </p>

          <Link
            href="/login"
            className="inline-block w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 rounded-xl transition text-center"
          >
            Back to Sign In
          </Link>
        </div>

      </div>
    </div>
  );
}
