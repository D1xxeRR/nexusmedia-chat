import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuthStore } from "../zustand/useAuthStore.js";
import GoogleAuthButton from "../components/GoogleAuthButton.jsx";
import AuthShell from "../components/landing/AuthShell.jsx";

const Login = () => {
  const [formData, setFormData] = useState({ identifier: "", password: "" });
  const { login, isLoggingIn } = useAuthStore();

  const handleSubmit = (e) => {
    e.preventDefault();
    login({ username: formData.identifier, password: formData.password });
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to continue the conversation."
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link to="/signup" className="text-aurora-pink hover:text-aurora-violet transition-colors font-semibold">
            Sign up
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-white/70 tracking-wide uppercase">
              Username or email
            </label>
          </div>
          <input
            type="text"
            className="input-aurora"
            placeholder="your_username or you@email.com"
            value={formData.identifier}
            onChange={(e) => setFormData({ ...formData, identifier: e.target.value })}
            required
            autoFocus
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-white/70 tracking-wide uppercase">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs text-aurora-cyan hover:text-white transition-colors"
            >
              Forgot?
            </Link>
          </div>
          <input
            type="password"
            className="input-aurora"
            placeholder="••••••••"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            required
          />
        </div>

        <button
          type="submit"
          className="btn-aurora w-full mt-2"
          disabled={isLoggingIn}
        >
          {isLoggingIn ? (
            <span className="loading loading-spinner loading-sm" />
          ) : (
            <>
              Log In
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </>
          )}
        </button>
      </form>

      <div className="flex items-center gap-3 my-5">
        <div className="flex-1 h-px bg-white/10" />
        <span className="text-[10px] tracking-[0.2em] text-white/40 font-semibold">OR</span>
        <div className="flex-1 h-px bg-white/10" />
      </div>

      <div className="flex justify-center">
        <GoogleAuthButton text="signin_with" />
      </div>
    </AuthShell>
  );
};

export default Login;
