import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Toaster } from "react-hot-toast";

import Landing from "./pages/Landing.jsx";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import SignUp from "./pages/SignUp.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import ImageLightbox from "./components/ImageLightbox.jsx";

import { useAuthStore } from "./zustand/useAuthStore.js";
import { useEmoteStore } from "./zustand/useEmoteStore.js";

const pageVariants = {
  initial: { opacity: 0, y: 14, filter: "blur(6px)" },
  enter:   { opacity: 1, y: 0,  filter: "blur(0px)" },
  exit:    { opacity: 0, y: -10, filter: "blur(6px)" },
};

const Page = ({ children }) => (
  <motion.div
    variants={pageVariants}
    initial="initial"
    animate="enter"
    exit="exit"
    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    className="min-h-screen"
  >
    {children}
  </motion.div>
);

const AnimatedRoutes = () => {
  const { authUser } = useAuthStore();
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route
          path="/"
          element={<Page>{authUser ? <Home /> : <Landing />}</Page>}
        />
        <Route
          path="/login"
          element={
            !authUser ? <Page><Login /></Page> : <Navigate to="/" replace />
          }
        />
        <Route
          path="/signup"
          element={
            !authUser ? <Page><SignUp /></Page> : <Navigate to="/" replace />
          }
        />
        <Route
          path="/forgot-password"
          element={
            !authUser ? <Page><ForgotPassword /></Page> : <Navigate to="/" replace />
          }
        />
        <Route
          path="/reset-password/:token"
          element={
            !authUser ? <Page><ResetPassword /></Page> : <Navigate to="/" replace />
          }
        />
      </Routes>
    </AnimatePresence>
  );
};

const App = () => {
  const { authUser, isCheckingAuth, checkAuth } = useAuthStore();
  const { fetchEmotes } = useEmoteStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (authUser) fetchEmotes();
  }, [authUser, fetchEmotes]);

  if (isCheckingAuth) {
    return (
      <div className="flex items-center justify-center h-screen aurora-bg">
        <span className="loading loading-spinner loading-lg text-primary" />
      </div>
    );
  }

  return (
    <>
      <AnimatedRoutes />

      <ImageLightbox />

      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: "rgba(18,13,31,0.92)",
            color: "#f0ecf9",
            border: "1px solid rgba(168,85,247,0.25)",
            backdropFilter: "blur(12px)",
          },
        }}
      />
    </>
  );
};

export default App;
