import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import Nebula from "./Nebula.jsx";

const NexusLogo = ({ size = 32 }) => (
  <div
    className="relative grid place-items-center rounded-xl"
    style={{
      width: size,
      height: size,
      background:
        "linear-gradient(135deg, rgba(168,85,247,0.25), rgba(6,182,212,0.25))",
      border: "1px solid rgba(255,255,255,0.1)",
    }}
  >
    <svg viewBox="0 0 24 24" width={size * 0.6} height={size * 0.6} fill="none">
      <defs>
        <linearGradient id="authlg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#a855f7" />
          <stop offset="60%" stopColor="#ec4899" />
          <stop offset="100%" stopColor="#06b6d4" />
        </linearGradient>
      </defs>
      <path d="M5 19V5h2.2L16 15.5V5h3v14h-2.2L8 8.5V19H5z" fill="url(#authlg)" />
    </svg>
  </div>
);

/**
 * Frosted auth card sitting on the Nebula background.
 * Provides a consistent shell for Login / SignUp / ForgotPassword / ResetPassword.
 */
const AuthShell = ({ title, subtitle, children, footer }) => (
  <Nebula>
    <div className="min-h-screen flex flex-col">
      <div className="px-6 py-5">
        <Link to="/" className="inline-flex items-center gap-2.5 group">
          <NexusLogo size={34} />
          <span className="text-lg font-display font-bold tracking-tight">
            Nexus<span className="gradient-text">Media</span>
          </span>
        </Link>
      </div>

      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-md"
        >
          <div className="auth-card p-8 md:p-9">
            <div className="mb-6 text-center">
              <h1 className="font-display text-2xl md:text-[1.75rem] font-bold tracking-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1.5 text-sm text-white/55 leading-relaxed">
                  {subtitle}
                </p>
              )}
            </div>

            {children}

            {footer && (
              <p className="text-center text-sm mt-6 text-white/55">
                {footer}
              </p>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  </Nebula>
);

export default AuthShell;
