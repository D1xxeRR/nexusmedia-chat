import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuthStore } from "../zustand/useAuthStore.js";
import GoogleAuthButton from "../components/GoogleAuthButton.jsx";
import AuthShell from "../components/landing/AuthShell.jsx";

const SignUp = () => {
  const [formData, setFormData] = useState({
    fullName: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    gender: "",
  });
  const { signup, isSigningUp } = useAuthStore();

  const handleSubmit = (e) => {
    e.preventDefault();
    signup(formData);
  };

  const set = (field) => (e) => setFormData({ ...formData, [field]: e.target.value });

  const Field = ({ label, children }) => (
    <div>
      <label className="block text-xs font-medium text-white/70 tracking-wide uppercase mb-1.5">
        {label}
      </label>
      {children}
    </div>
  );

  return (
    <AuthShell
      title="Create your account"
      subtitle="Join the conversation — it takes 30 seconds."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="text-aurora-pink hover:text-aurora-violet transition-colors font-semibold">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <Field label="Full name">
          <input
            type="text"
            className="input-aurora"
            placeholder="Jane Doe"
            value={formData.fullName}
            onChange={set("fullName")}
            required
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Username">
            <input
              type="text"
              className="input-aurora"
              placeholder="janedoe"
              value={formData.username}
              onChange={set("username")}
              required
            />
          </Field>

          <Field label="Email">
            <input
              type="email"
              className="input-aurora"
              placeholder="you@email.com"
              value={formData.email}
              onChange={set("email")}
              required
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Password">
            <input
              type="password"
              className="input-aurora"
              placeholder="Min. 6"
              value={formData.password}
              onChange={set("password")}
              required
            />
          </Field>

          <Field label="Confirm">
            <input
              type="password"
              className="input-aurora"
              placeholder="••••••"
              value={formData.confirmPassword}
              onChange={set("confirmPassword")}
              required
            />
          </Field>
        </div>

        <Field label="Gender">
          <div className="flex gap-2">
            {[
              { value: "male",   label: "Male" },
              { value: "female", label: "Female" },
            ].map((opt) => {
              const active = formData.gender === opt.value;
              return (
                <label
                  key={opt.value}
                  className={`flex-1 cursor-pointer rounded-xl px-3 py-2.5 text-center text-sm font-medium transition-all ${
                    active
                      ? "text-white border"
                      : "text-white/60 border border-white/10 hover:border-white/25 hover:text-white/85"
                  }`}
                  style={
                    active
                      ? {
                          background:
                            "linear-gradient(135deg, rgba(168,85,247,0.25), rgba(236,72,153,0.2))",
                          borderColor: "rgba(168,85,247,0.55)",
                          boxShadow:
                            "0 8px 24px -10px rgba(168,85,247,0.45), inset 0 1px 0 rgba(255,255,255,0.12)",
                        }
                      : { background: "rgba(255,255,255,0.025)" }
                  }
                >
                  <input
                    type="radio"
                    name="gender"
                    value={opt.value}
                    className="sr-only"
                    checked={active}
                    onChange={set("gender")}
                  />
                  {opt.label}
                </label>
              );
            })}
          </div>
        </Field>

        <button
          type="submit"
          className="btn-aurora w-full mt-2"
          disabled={isSigningUp}
        >
          {isSigningUp ? (
            <span className="loading loading-spinner loading-sm" />
          ) : (
            <>
              Create account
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
        <GoogleAuthButton text="signup_with" />
      </div>
    </AuthShell>
  );
};

export default SignUp;
