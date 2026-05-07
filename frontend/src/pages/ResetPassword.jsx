import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuthStore } from "../zustand/useAuthStore.js";
import AuthShell from "../components/landing/AuthShell.jsx";

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { resetPassword } = useAuthStore();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const ok = await resetPassword(token, password, confirmPassword);
    setSubmitting(false);
    if (ok) navigate("/", { replace: true });
  };

  return (
    <AuthShell
      title="Set a new password"
      subtitle="Choose something strong — at least 6 characters."
      footer={
        <Link to="/login" className="text-aurora-cyan hover:text-white transition-colors">
          Back to login
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-white/70 tracking-wide uppercase mb-1.5">
            New password
          </label>
          <input
            type="password"
            className="input-aurora"
            placeholder="Min. 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            autoFocus
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-white/70 tracking-wide uppercase mb-1.5">
            Confirm password
          </label>
          <input
            type="password"
            className="input-aurora"
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            minLength={6}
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
            "Update password"
          )}
        </button>
      </form>
    </AuthShell>
  );
};

export default ResetPassword;
