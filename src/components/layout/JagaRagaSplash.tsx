"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function JagaRagaSplash() {
  const [show, setShow] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShow(false);
    }, 2400);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!show) return;

    const timer = setTimeout(() => {
      setShow(false);
    }, 2400);

    return () => clearTimeout(timer);
  }, [show]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="jagaraga-splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45, ease: "easeInOut" } }}
          className="fixed inset-0 z-[100] bg-slate-50 flex flex-col items-center justify-center gap-5 select-none"
        >
          {/* Animasi Morphing: Bulat -> Kotak -> Berputar jadi Wadah Logo */}
          <motion.div
            initial={{ scale: 0.6, borderRadius: "9999px", rotate: 0 }}
            animate={{
              scale: [0.6, 1.08, 1, 1],
              borderRadius: ["9999px", "9999px", "24px", "24px"],
              rotate: [0, 0, 180, 360],
              backgroundColor: ["#0d9488", "#14b8a6", "#0d9488", "#0d9488"],
            }}
            transition={{
              duration: 1.3,
              times: [0, 0.35, 0.7, 1],
              ease: "easeInOut",
            }}
            className="w-20 h-20 shadow-xl shadow-teal-200/80 flex items-center justify-center"
          >
            {/* Animasi Garis SVG ala Manim: Detak Jantung */}
            <svg
              viewBox="0 0 64 64"
              className="w-11 h-11 text-white"
              fill="none"
              stroke="currentColor"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <motion.path
                d="M10 34 H22 L27 20 L35 46 L41 28 L45 34 H54"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{
                  delay: 0.75,
                  duration: 0.85,
                  ease: "easeInOut",
                }}
              />
            </svg>
          </motion.div>

          {/* Teks Brand JagaRaga Muncul Mulus */}
          <div className="text-center overflow-hidden">
            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.15, duration: 0.5, ease: "easeOut" }}
              className="text-3xl font-extrabold tracking-tight text-slate-900"
            >
              Jaga<span className="text-teal-600">Raga</span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.4, duration: 0.45, ease: "easeOut" }}
              className="text-xs font-semibold text-slate-500 mt-1"
            >
              Sistem Informasi & Antrean Klinik
            </motion.p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
