import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import Nebula from "../components/landing/Nebula.jsx";
import TiltCard from "../components/landing/TiltCard.jsx";

// ── Logo mark ──────────────────────────────────────────────
const NexusLogo = ({ size = 32 }) => (
  <div
    className="relative grid place-items-center rounded-xl"
    style={{
      width: size,
      height: size,
      background:
        "linear-gradient(135deg, rgba(168,85,247,0.2), rgba(6,182,212,0.2))",
      border: "1px solid rgba(255,255,255,0.08)",
    }}
  >
    <svg viewBox="0 0 24 24" width={size * 0.6} height={size * 0.6} fill="none">
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#a855f7" />
          <stop offset="60%" stopColor="#ec4899" />
          <stop offset="100%" stopColor="#06b6d4" />
        </linearGradient>
      </defs>
      <path
        d="M5 19V5h2.2L16 15.5V5h3v14h-2.2L8 8.5V19H5z"
        fill="url(#lg)"
      />
    </svg>
  </div>
);

// ── Navbar ─────────────────────────────────────────────────
const Navbar = () => (
  <motion.header
    initial={{ y: -30, opacity: 0 }}
    animate={{ y: 0, opacity: 1 }}
    transition={{ duration: 0.6, ease: "easeOut" }}
    className="sticky top-0 z-30 backdrop-blur-xl bg-[#0a0613]/60 border-b border-white/5"
  >
    <nav className="max-w-7xl mx-auto flex items-center justify-between px-6 py-4">
      <Link to="/" className="flex items-center gap-2.5 group">
        <NexusLogo size={36} />
        <span className="text-xl font-display font-bold tracking-tight">
          Nexus<span className="gradient-text">Media</span>
        </span>
      </Link>

      <div className="hidden md:flex items-center gap-8 text-sm text-white/70">
        <a href="#features" className="hover:text-white transition-colors">Features</a>
        <a href="#experience" className="hover:text-white transition-colors">Experience</a>
        <a href="#about" className="hover:text-white transition-colors">About</a>
      </div>

      <div className="flex items-center gap-2.5">
        <Link to="/login" className="btn-ghost-aurora !py-2 !px-4 text-sm">Log in</Link>
        <Link to="/signup" className="btn-aurora !py-2 !px-4 text-sm">Get started</Link>
      </div>
    </nav>
  </motion.header>
);

// ── Chat preview (inside tilt card) ────────────────────────
const ChatPreview = () => (
  <div className="relative rounded-2xl overflow-hidden glass-strong shadow-2xl w-[22rem] md:w-[26rem]">
    {/* Header */}
    <div className="flex items-center gap-3 px-4 py-3 border-b border-white/5">
      <div className="relative">
        <div
          className="w-9 h-9 rounded-full"
          style={{ background: "linear-gradient(135deg,#a855f7,#ec4899)" }}
        />
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-[#120d1f]" />
      </div>
      <div>
        <p className="text-sm font-semibold">Luna Park</p>
        <p className="text-[11px] text-white/40">online · typing…</p>
      </div>
    </div>

    {/* Messages */}
    <div className="p-4 space-y-3 text-sm">
      <div className="flex">
        <div
          className="max-w-[75%] px-3.5 py-2 rounded-2xl rounded-tl-sm"
          style={{ background: "rgba(255,255,255,0.06)" }}
        >
          Just sent you the gallery 📸
        </div>
      </div>
      <div className="flex justify-end">
        <div
          className="max-w-[75%] px-3.5 py-2 rounded-2xl rounded-tr-sm text-white"
          style={{
            background: "linear-gradient(135deg,#7b3fff 0%,#ec4899 100%)",
            boxShadow: "0 8px 30px -8px rgba(236,72,153,0.5)",
          }}
        >
          These look unreal! 🔥
        </div>
      </div>
      <div className="flex">
        <div
          className="max-w-[80%] overflow-hidden rounded-2xl rounded-tl-sm"
          style={{ background: "rgba(255,255,255,0.04)" }}
        >
          <div
            className="h-28"
            style={{
              background:
                "linear-gradient(135deg,#06b6d4 0%,#a855f7 50%,#ec4899 100%)",
            }}
          />
          <div className="px-3 py-2 flex flex-wrap gap-1.5">
            <span className="text-[10px] text-white/50">#sunset</span>
            <span className="text-[10px] text-white/50">#mountain</span>
            <span className="text-[10px] text-white/50">#golden-hour</span>
          </div>
        </div>
      </div>
      <div className="flex">
        <div
          className="px-3.5 py-2.5 rounded-2xl rounded-tl-sm inline-flex items-center gap-1"
          style={{ background: "rgba(255,255,255,0.06)" }}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-white/50 animate-bounce [animation-delay:0ms]" />
          <span className="w-1.5 h-1.5 rounded-full bg-white/50 animate-bounce [animation-delay:150ms]" />
          <span className="w-1.5 h-1.5 rounded-full bg-white/50 animate-bounce [animation-delay:300ms]" />
        </div>
      </div>
    </div>

    {/* Input */}
    <div className="px-4 py-3 border-t border-white/5 flex items-center gap-2">
      <div
        className="flex-1 text-xs px-3 py-2 rounded-lg text-white/40"
        style={{ background: "rgba(255,255,255,0.04)" }}
      >
        Say something nice…
      </div>
      <button
        className="w-8 h-8 rounded-lg grid place-items-center text-white"
        style={{ background: "linear-gradient(135deg,#7b3fff,#ec4899)" }}
      >
        <svg className="w-3.5 h-3.5 rotate-90" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
        </svg>
      </button>
    </div>
  </div>
);

// ── Hero ───────────────────────────────────────────────────
const Hero = () => (
  <section className="relative max-w-7xl mx-auto px-6 pt-20 pb-24 lg:pt-28 lg:pb-32 grid lg:grid-cols-2 gap-16 items-center">
    {/* Copy */}
    <motion.div
      initial="hidden"
      animate="show"
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: 0.12 } },
      }}
    >
      <motion.div
        variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full glass text-xs font-medium tracking-wide text-white/80 mb-6"
      >
        <span className="relative flex h-2 w-2">
          <span className="absolute inset-0 rounded-full bg-aurora-pink animate-ping opacity-75" />
          <span className="relative rounded-full h-2 w-2 bg-aurora-pink" />
        </span>
        Now in public beta · v1.0
      </motion.div>

      <motion.h1
        variants={{ hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0 } }}
        className="font-display text-5xl md:text-6xl lg:text-7xl font-bold leading-[1.05] tracking-tight text-balance"
      >
        Where every <span className="gradient-text">conversation</span> feels
        <br />
        <span className="gradient-text-warm">alive.</span>
      </motion.h1>

      <motion.p
        variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}
        className="mt-6 text-lg text-white/65 max-w-xl leading-relaxed"
      >
        NexusMedia is a real-time social platform built for expressive chat —
        voice, photos with AI-powered tags, group rooms, 7TV emotes, and a
        beautifully fluid interface that moves at the speed of thought.
      </motion.p>

      <motion.div
        variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}
        className="mt-9 flex flex-wrap items-center gap-3"
      >
        <Link to="/signup" className="btn-aurora">
          Create your account
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
          </svg>
        </Link>
        <Link to="/login" className="btn-ghost-aurora">
          I have an account
        </Link>
      </motion.div>

      <motion.div
        variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}
        className="mt-10 flex items-center gap-6 text-xs text-white/45"
      >
        <div className="flex items-center gap-2">
          <div className="flex -space-x-2">
            {["#a855f7", "#ec4899", "#06b6d4", "#fbbf24"].map((c, i) => (
              <div
                key={i}
                className="w-7 h-7 rounded-full border-2 border-[#0a0613]"
                style={{ background: `linear-gradient(135deg, ${c}, #1a1530)` }}
              />
            ))}
          </div>
          <span>Trusted by early pioneers</span>
        </div>
        <div className="hidden sm:flex items-center gap-1.5">
          <span className="text-amber-400">★★★★★</span>
          <span>4.9 delight score</span>
        </div>
      </motion.div>
    </motion.div>

    {/* 3D Chat card */}
    <motion.div
      initial={{ opacity: 0, x: 40, rotateY: -20 }}
      animate={{ opacity: 1, x: 0, rotateY: 0 }}
      transition={{ duration: 0.9, delay: 0.2, ease: "easeOut" }}
      className="perspective-1000 flex justify-center lg:justify-end"
    >
      <div className="relative">
        {/* Floating accent dots */}
        <motion.div
          className="absolute -top-8 -left-8 w-16 h-16 rounded-2xl"
          style={{ background: "linear-gradient(135deg,#06b6d4,#10d9b4)" }}
          animate={{ y: [0, -12, 0], rotate: [0, 10, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute -bottom-10 -right-10 w-20 h-20 rounded-full blur-sm"
          style={{
            background: "linear-gradient(135deg,#fbbf24,#fb7185)",
            opacity: 0.9,
          }}
          animate={{ y: [0, 14, 0], scale: [1, 1.1, 1] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute top-1/2 -right-16 w-10 h-10 rounded-full"
          style={{
            background: "radial-gradient(circle,#c4b5fd,transparent 70%)",
          }}
          animate={{ x: [0, 10, 0], opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        />

        <TiltCard max={14}>
          <ChatPreview />
        </TiltCard>

        {/* Soft under-glow */}
        <div
          className="absolute -inset-6 -z-10 rounded-[3rem] blur-3xl opacity-70"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(168,85,247,0.35), transparent 70%)",
          }}
        />
      </div>
    </motion.div>
  </section>
);

// ── Features grid ──────────────────────────────────────────
const features = [
  {
    title: "Real-time messaging",
    desc: "Socket-powered delivery with typing indicators, read receipts, and live presence — built for the speed of real conversation.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
      </svg>
    ),
    gradient: "from-aurora-violet to-aurora-pink",
  },
  {
    title: "AI photo tagging",
    desc: "Drop an image and we auto-tag objects and scenes with on-device ML. Search your entire photo history by keyword.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ),
    gradient: "from-aurora-cyan to-aurora-mint",
  },
  {
    title: "Voice & files",
    desc: "Record voice notes with animated waveforms. Share PDFs, sheets, and decks with tasteful previews and type-color chips.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 11a7 7 0 01-14 0m7 7v4m0 0H8m4 0h4M12 3a4 4 0 014 4v4a4 4 0 11-8 0V7a4 4 0 014-4z" />
      </svg>
    ),
    gradient: "from-aurora-amber to-aurora-coral",
  },
  {
    title: "Group rooms",
    desc: "Spin up a room in a tap. Drag-drop pin favorites, share galleries, and keep big conversations organized with threads.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5 5 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zM7 10h2m4 0h2" />
      </svg>
    ),
    gradient: "from-aurora-indigo to-aurora-violet",
  },
  {
    title: "7TV emotes",
    desc: "Native 7TV emote support with autocomplete. Express yourself like you're already in your favorite stream.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    gradient: "from-aurora-pink to-aurora-amber",
  },
  {
    title: "Private by default",
    desc: "HttpOnly JWT sessions, encrypted transport, and no creepy analytics. Your words stay yours.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
      </svg>
    ),
    gradient: "from-aurora-cyan to-aurora-indigo",
  },
];

const FeatureCard = ({ feature, i }) => (
  <motion.div
    initial={{ opacity: 0, y: 30 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-80px" }}
    transition={{ duration: 0.6, delay: i * 0.08, ease: "easeOut" }}
  >
    <TiltCard max={6} className="h-full">
      <div className="group relative h-full glass rounded-2xl p-6 overflow-hidden transition-colors hover:border-white/15">
        {/* Hover spotlight */}
        <div
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
          style={{
            background:
              "radial-gradient(600px circle at var(--x,50%) var(--y,50%), rgba(168,85,247,0.12), transparent 40%)",
          }}
        />
        <div
          className={`relative w-12 h-12 rounded-xl grid place-items-center mb-5 bg-gradient-to-br ${feature.gradient} text-white shadow-glow`}
        >
          <div className="w-6 h-6">{feature.icon}</div>
        </div>
        <h3 className="relative text-lg font-display font-semibold mb-2">
          {feature.title}
        </h3>
        <p className="relative text-sm text-white/55 leading-relaxed">
          {feature.desc}
        </p>
      </div>
    </TiltCard>
  </motion.div>
);

const Features = () => (
  <section id="features" className="relative max-w-7xl mx-auto px-6 py-24">
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6 }}
      className="max-w-2xl mb-16"
    >
      <span className="text-xs font-semibold tracking-[0.2em] text-aurora-cyan uppercase">
        Built for expression
      </span>
      <h2 className="mt-3 text-4xl md:text-5xl font-display font-bold leading-tight text-balance">
        Everything you need to <span className="gradient-text">connect</span>,
        nothing you don&apos;t.
      </h2>
      <p className="mt-4 text-white/60 leading-relaxed">
        Rich media meets a calm, considered interface. We obsess over the small
        moments so the conversation takes center stage.
      </p>
    </motion.div>

    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
      {features.map((f, i) => (
        <FeatureCard key={f.title} feature={f} i={i} />
      ))}
    </div>
  </section>
);

// ── Experience strip (marquee of capabilities) ─────────────
const ExperienceStrip = () => {
  const items = [
    "↯ typing indicators",
    "◉ presence",
    "✦ reactions",
    "⟲ reply threads",
    "⌘ forwarding",
    "◈ pinned",
    "♪ voice notes",
    "✧ emotes",
    "⟡ file previews",
    "◯ photo tags",
  ];
  return (
    <section id="experience" className="relative py-14 border-y border-white/5 bg-white/[0.015] overflow-hidden">
      <div className="flex gap-10 animate-[shimmer_40s_linear_infinite] whitespace-nowrap">
        {[...items, ...items, ...items].map((t, i) => (
          <span
            key={i}
            className="text-2xl md:text-3xl font-display font-semibold text-white/30 hover:text-white transition-colors"
          >
            {t}
          </span>
        ))}
      </div>
      <style>{`
        @keyframes marquee { from {transform:translateX(0)} to {transform:translateX(-33.33%)} }
        section#experience > div { animation: marquee 30s linear infinite; }
      `}</style>
    </section>
  );
};

// ── CTA ────────────────────────────────────────────────────
const CTA = () => (
  <section id="about" className="relative max-w-5xl mx-auto px-6 py-28 text-center">
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7 }}
      className="relative rounded-3xl p-10 md:p-16 overflow-hidden"
      style={{
        background:
          "linear-gradient(135deg, rgba(168,85,247,0.12), rgba(6,182,212,0.08))",
        border: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      <div
        className="absolute inset-0 opacity-40"
        style={{
          background:
            "radial-gradient(ellipse at top, rgba(236,72,153,0.35), transparent 60%)",
        }}
      />
      <h2 className="relative font-display text-4xl md:text-5xl font-bold leading-tight text-balance">
        Your next conversation is <span className="gradient-text-warm">one click away.</span>
      </h2>
      <p className="relative mt-4 text-white/60 max-w-xl mx-auto">
        Join NexusMedia free. No credit card. Just better chat.
      </p>
      <div className="relative mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/signup" className="btn-aurora">Create account</Link>
        <Link to="/login" className="btn-ghost-aurora">Log in</Link>
      </div>
    </motion.div>
  </section>
);

// ── Footer ─────────────────────────────────────────────────
const Footer = () => (
  <footer className="border-t border-white/5">
    <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-white/40">
      <div className="flex items-center gap-2.5">
        <NexusLogo size={28} />
        <span className="font-display font-semibold text-white/70">
          Nexus<span className="gradient-text">Media</span>
        </span>
      </div>
      <p>© 2026 NexusMedia. Crafted with ✦ for real conversations.</p>
    </div>
  </footer>
);

// ── Page ───────────────────────────────────────────────────
const Landing = () => {
  return (
    <Nebula>
      <Navbar />
      <Hero />
      <ExperienceStrip />
      <Features />
      <CTA />
      <Footer />
    </Nebula>
  );
};

export default Landing;
