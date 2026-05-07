import { motion } from "framer-motion";
import Sidebar from "../components/Sidebar.jsx";
import MessageContainer from "../components/MessageContainer.jsx";
import CosmicBackground from "../components/effects/CosmicBackground.jsx";

const Home = () => (
  <CosmicBackground fullHeight>
    <div className="h-screen w-full flex items-center justify-center p-4 md:p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.985 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex h-full w-full max-w-7xl overflow-hidden rounded-2xl"
        style={{
          background:
            "linear-gradient(135deg, rgba(18,13,31,0.28) 0%, rgba(12,8,24,0.32) 100%)",
          backdropFilter: "blur(28px) saturate(180%)",
          WebkitBackdropFilter: "blur(28px) saturate(180%)",
          border: "1px solid rgba(255,255,255,0.13)",
          boxShadow:
            "0 40px 80px -30px rgba(0,0,0,0.35), 0 0 100px -40px rgba(168,85,247,0.25), inset 0 1px 0 rgba(255,255,255,0.08)",
        }}
      >
        <div
          className="pointer-events-none absolute inset-0 rounded-2xl"
          style={{
            padding: 1,
            background:
              "linear-gradient(135deg, rgba(168,85,247,0.35), transparent 40%, rgba(6,182,212,0.25))",
            WebkitMask:
              "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
            WebkitMaskComposite: "xor",
            maskComposite: "exclude",
          }}
        />

        <Sidebar />
        <MessageContainer />
      </motion.div>
    </div>
  </CosmicBackground>
);

export default Home;
