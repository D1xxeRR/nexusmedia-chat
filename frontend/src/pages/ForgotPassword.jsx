import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuthStore } from "../zustand/useAuthStore.js";
import AuthShell from "../components/landing/AuthShell.jsx";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { forgotPassword } = useAuthStore();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const ok = await forgotPassword(email);
    setSubmitting(false);
    if (ok) setSent(true);
  };

  if (sent) {
    return (
      <AuthShell
        title="Check your inbox"
        subtitle={
          <>
            If an account exists for <b className="text-white/80">{email}</b>,
            a reset link has been sent.
          </>
        }
      >
        <div className="text-center space-y-5">
          <div
            className="mx-auto w-16 h-16 rounded-2xl grid place-items-center"
            style={{
              background:
                "linear-gradient(135deg, rgba(6,182,212,0.2), rgba(16,217,180,0.15))",
              border: "1px solid rgba(6,182,212,0.3)",
              boxShadow: "0 10px 40px -10px rgba(6,182,212,0.5)",
            }}
          >
            <svg className="w-8 h-8 text-aurora-cyan" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <p className="text-sm text-white/60 leading-relaxed">
            Check spam if you don&apos;t see it. The link is valid for 30 minutes.
          </p>
          <Link to="/login" className="btn-aurora w-full">
            Back to login
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Forgot password"
      subtitle="We'll send you a link to set a new password."
      footer={
        <>
          Remembered it?{" "}
          <Link to="/login" className="text-aurora-pink hover:text-aurora-violet transition-colors font-semibold">
            Back to login
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-white/70 tracking-wide uppercase mb-1.5">
            Email
          </label>
          <input
            type="email"
            className="input-aurora"
            placeholder="you@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus
          />
        </div>

        <button
          type="submit"
          className="btn-aurora w-full mt-2"
          disabled={submitting}
        >
          {submitting ? (
            <span className="loading loading-spinner loading-sm" />
          ) : (
            "Send reset link"
          )}
        </button>
      </form>
    </AuthShell>
  );
};

export default ForgotPassword;
