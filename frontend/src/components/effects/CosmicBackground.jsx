import { motion } from "framer-motion";

const rand = (seed) => {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
};

const FAR_STARS = Array.from({ length: 180 }, (_, i) => ({
  id: i,
  top: rand(i * 3.7 + 1) * 100,
  left: rand(i * 7.13 + 2) * 100,
  size: 0.6 + rand(i * 5.29 + 3) * 0.9,
  opacity: 0.3 + rand(i * 9.87 + 4) * 0.5,
  color:
    i % 5 === 0 ? "#fde4ff" :
    i % 5 === 1 ? "#cbd5ff" :
    i % 5 === 2 ? "#a5f3fc" : "#ffffff",
}));

const TWINKLE_STARS = Array.from({ length: 55 }, (_, i) => ({
  id: i,
  top: rand(i * 11.41 + 10) * 100,
  left: rand(i * 13.7 + 20) * 100,
  size: 1.2 + rand(i * 5.1 + 30) * 1.8,
  duration: 2 + rand(i * 3.9 + 40) * 4,
  delay: rand(i * 7.3 + 50) * -6,
  color:
    i % 4 === 0 ? "#c4b5fd" :
    i % 4 === 1 ? "#f0abfc" :
    i % 4 === 2 ? "#67e8f9" : "#fef3c7",
}));

const BIG_STARS = Array.from({ length: 8 }, (_, i) => ({
  id: i,
  top: 10 + rand(i * 17.3 + 100) * 80,
  left: 8 + rand(i * 23.1 + 200) * 84,
  size: 3 + rand(i * 19.7 + 300) * 2.5,
  duration: 3 + rand(i * 7.7 + 400) * 3,
  delay: rand(i * 13.3 + 500) * -5,
  color:
    i % 3 === 0 ? "#f0abfc" :
    i % 3 === 1 ? "#a5f3fc" : "#fef3c7",
}));

const METEORS = Array.from({ length: 9 }, (_, i) => ({
  id: i,
  top: rand(i * 31.4 + 1000) * 60,
  left: rand(i * 17.3 + 2000) * 95,
  duration: 1.5 + rand(i * 11.7 + 3000) * 1.5,
  delay: 0.3 + i * 0.6 + rand(i * 5.1 + 4000) * 0.8,
  length: 120 + rand(i * 13.9 + 5000) * 100,
}));

const CosmicBackground = ({ children, fullHeight = false, meteorRepeatStep = 2 }) => {
  const heightClass = fullHeight ? "h-screen" : "min-h-screen";

  return (
    <div className={`relative ${heightClass} overflow-hidden bg-[#05030f]`}>
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 20% 10%, rgba(76,29,149,0.35) 0%, transparent 50%), radial-gradient(ellipse at 80% 90%, rgba(14,116,144,0.3) 0%, transparent 55%), radial-gradient(ellipse at 50% 50%, rgba(12,8,26,1) 0%, #05030f 80%)",
        }}
      />

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div
          className="absolute -top-40 -left-40 w-[50rem] h-[50rem] rounded-full blur-[140px]"
          style={{
            background:
              "radial-gradient(circle, rgba(168,85,247,0.45) 0%, rgba(168,85,247,0.1) 40%, transparent 70%)",
          }}
          animate={{ x: [0, 80, -40, 0], y: [0, 50, 30, 0] }}
          transition={{ duration: 45, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute top-1/4 -right-40 w-[44rem] h-[44rem] rounded-full blur-[140px]"
          style={{
            background:
              "radial-gradient(circle, rgba(236,72,153,0.35) 0%, rgba(236,72,153,0.08) 40%, transparent 70%)",
          }}
          animate={{ x: [0, -60, 40, 0], y: [0, -40, 20, 0] }}
          transition={{ duration: 52, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute -bottom-40 left-1/4 w-[52rem] h-[52rem] rounded-full blur-[150px]"
          style={{
            background:
              "radial-gradient(circle, rgba(6,182,212,0.35) 0%, rgba(6,182,212,0.08) 40%, transparent 70%)",
          }}
          animate={{ x: [0, 70, -50, 0], y: [0, -30, 40, 0] }}
          transition={{ duration: 58, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute top-[15%] right-[25%] w-[24rem] h-[24rem] rounded-full blur-[100px]"
          style={{
            background:
              "radial-gradient(circle, rgba(251,191,36,0.18) 0%, rgba(251,146,60,0.08) 40%, transparent 70%)",
          }}
          animate={{ scale: [1, 1.1, 1], opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <div className="pointer-events-none absolute inset-0">
        {FAR_STARS.map((s) => (
          <span
            key={s.id}
            className="absolute rounded-full"
            style={{
              top: `${s.top}%`,
              left: `${s.left}%`,
              width: s.size,
              height: s.size,
              background: s.color,
              opacity: s.opacity,
              boxShadow: `0 0 ${s.size * 2}px ${s.color}`,
            }}
          />
        ))}
      </div>

      <div className="pointer-events-none absolute inset-0">
        {TWINKLE_STARS.map((s) => (
          <motion.span
            key={s.id}
            className="absolute rounded-full"
            style={{
              top: `${s.top}%`,
              left: `${s.left}%`,
              width: s.size,
              height: s.size,
              background: s.color,
              boxShadow: `0 0 ${s.size * 3}px ${s.color}`,
            }}
            animate={{ opacity: [0.2, 1, 0.2], scale: [0.8, 1.2, 0.8] }}
            transition={{
              duration: s.duration,
              repeat: Infinity,
              ease: "easeInOut",
              delay: s.delay,
            }}
          />
        ))}
      </div>

      <div className="pointer-events-none absolute inset-0">
        {BIG_STARS.map((s) => (
          <motion.div
            key={s.id}
            className="absolute"
            style={{
              top: `${s.top}%`,
              left: `${s.left}%`,
              width: s.size * 14,
              height: s.size * 14,
              marginLeft: -s.size * 7,
              marginTop: -s.size * 7,
            }}
            animate={{ opacity: [0.5, 1, 0.5], rotate: [0, 45, 0] }}
            transition={{
              duration: s.duration,
              repeat: Infinity,
              ease: "easeInOut",
              delay: s.delay,
            }}
          >
            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{
                width: s.size * 2,
                height: s.size * 2,
                background: s.color,
                boxShadow: `0 0 ${s.size * 6}px ${s.color}, 0 0 ${s.size * 12}px ${s.color}`,
              }}
            />
            <div
              className="absolute left-1/2 top-0 -translate-x-1/2"
              style={{
                width: 1,
                height: "100%",
                background: `linear-gradient(to bottom, transparent 0%, ${s.color} 50%, transparent 100%)`,
                opacity: 0.7,
              }}
            />
            <div
              className="absolute top-1/2 left-0 -translate-y-1/2"
              style={{
                height: 1,
                width: "100%",
                background: `linear-gradient(to right, transparent 0%, ${s.color} 50%, transparent 100%)`,
                opacity: 0.7,
              }}
            />
          </motion.div>
        ))}
      </div>

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {METEORS.map((m) => (
          <motion.div
            key={m.id}
            className="absolute"
            style={{ top: `${m.top}%`, left: `${m.left}%` }}
            animate={{ x: [0, -800], y: [0, 560], opacity: [0, 1, 1, 0] }}
            transition={{
              duration: m.duration,
              repeat: Infinity,
              repeatDelay: 8 + m.id * meteorRepeatStep,
              delay: m.delay,
              ease: "easeOut",
              times: [0, 0.1, 0.7, 1],
            }}
          >
            <div
              style={{
                width: m.length,
                height: 1.5,
                background:
                  "linear-gradient(to right, #ffffff 0%, rgba(255,255,255,0.7) 25%, rgba(200,220,255,0.25) 60%, transparent 100%)",
                transform: "rotate(-35deg)",
                transformOrigin: "left center",
                filter:
                  "drop-shadow(0 0 4px rgba(255,255,255,0.9)) drop-shadow(0 0 8px rgba(180,200,255,0.5))",
              }}
            />
          </motion.div>
        ))}
      </div>

      <div
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
        }}
      />

      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 40%, rgba(5,3,15,0.7) 100%)",
        }}
      />

      <div className="relative z-10">{children}</div>
    </div>
  );
};

export default CosmicBackground;
