"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldCheck, HeartPulse } from "lucide-react";

interface RoleEntrySplashProps {
  role: "PASIEN" | "ADMIN";
  name: string;
  onComplete?: () => void;
}

export default function RoleEntrySplash({
  role,
  name,
  onComplete,
}: RoleEntrySplashProps) {
  const [visible, setVisible] = useState(true);
  const isAdmin = role === "ADMIN";

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      onComplete?.();
    }, 2300);

    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key={`role-splash-${role}`}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45, ease: "easeInOut" } }}
          className={`fixed inset-0 z-[95] flex flex-col items-center justify-center p-6 select-none ${
            isAdmin
              ? "bg-slate-900 text-white"
              : "bg-teal-50 text-slate-900"
          }`}
        >
          {/* Area Panggung: Karakter berjalan masuk ke Pintu Klinik */}
          <div className="relative w-72 sm:w-80 h-44 flex items-end justify-between border-b-4 border-teal-500/40 overflow-hidden px-4 pb-0">
            {/* Cahaya Hangat dari Dalam Pintu */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: [0, 0.9, 1], scale: [0.8, 1.05, 1] }}
              transition={{ delay: 0.6, duration: 1.0 }}
              className={`absolute right-6 bottom-0 w-24 h-36 rounded-t-3xl blur-xl ${
                isAdmin ? "bg-cyan-400/25" : "bg-teal-300/60"
              }`}
            />

            {/* Karakter Berjalan dari Kiri ke Pintu */}
            <motion.div
              initial={{ x: -20, y: 0, opacity: 1 }}
              animate={{
                x: [0, 55, 115, 165],
                y: [0, -8, 0, -6, 0, -5, 0],
                opacity: [1, 1, 1, 0],
                scale: [1, 1, 0.95, 0.8],
              }}
              transition={{
                duration: 1.9,
                ease: "easeInOut",
              }}
              className="relative z-10 flex flex-col items-center mb-1"
            >
              {/* SVG Karakter Sederhana */}
              <svg
                viewBox="0 0 64 80"
                className="w-16 h-20 drop-shadow-md"
                fill="none"
              >
                {/* Kepala */}
                <circle
                  cx="32"
                  cy="16"
                  r="11"
                  fill={isAdmin ? "#e2e8f0" : "#fcd34d"}
                />
                {/* Rambut / Topi Medis */}
                {isAdmin ? (
                  <path
                    d="M21 15 C21 6, 43 6, 43 15 L43 12 L21 12 Z"
                    fill="#0ea5e9"
                  />
                ) : (
                  <path
                    d="M21 16 C21 5, 43 5, 43 14 C38 11, 26 11, 21 16 Z"
                    fill="#334155"
                  />
                )}
                {/* Badan (Jas Admin vs Baju Pasien) */}
                <rect
                  x="20"
                  y="30"
                  width="24"
                  height="28"
                  rx="8"
                  fill={isAdmin ? "#f8fafc" : "#0d9488"}
                />
                {/* Aksen Dasi/Lanyard Admin atau Plus Medis */}
                {isAdmin ? (
                  <>
                    <path d="M32 30 L28 46 L32 50 L36 46 Z" fill="#0284c7" />
                    {/* Clipboard kecil */}
                    <rect
                      x="40"
                      y="38"
                      width="10"
                      height="13"
                      rx="2"
                      fill="#0f172a"
                      stroke="#38bdf8"
                      strokeWidth="1.5"
                    />
                  </>
                ) : (
                  <path
                    d="M32 37 V47 M27 42 H37"
                    stroke="#ccfbf1"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                )}
                {/* Kaki */}
                <rect
                  x="23"
                  y="56"
                  width="7"
                  height="18"
                  rx="3.5"
                  fill={isAdmin ? "#334155" : "#0f172a"}
                />
                <rect
                  x="34"
                  y="56"
                  width="7"
                  height="18"
                  rx="3.5"
                  fill={isAdmin ? "#334155" : "#0f172a"}
                />
              </svg>
            </motion.div>

            {/* Pintu Klinik yang Terbuka */}
            <div className="relative z-0 w-24 h-36 mr-2">
              {/* Kusen & Bagian Dalam Pintu */}
              <div
                className={`absolute inset-0 rounded-t-3xl border-4 border-b-0 flex flex-col items-center justify-center ${
                  isAdmin
                    ? "bg-slate-800 border-cyan-500/70"
                    : "bg-teal-100 border-teal-600"
                }`}
              >
                <span
                  className={`text-[10px] font-extrabold tracking-widest uppercase mb-2 ${
                    isAdmin ? "text-cyan-300" : "text-teal-700"
                  }`}
                >
                  {isAdmin ? "ADMIN" : "KLINIK"}
                </span>
                {isAdmin ? (
                  <ShieldCheck className="w-7 h-7 text-cyan-400" />
                ) : (
                  <HeartPulse className="w-7 h-7 text-teal-600" />
                )}
              </div>

              {/* Daun Pintu yang Berayun Terbuka */}
              <motion.div
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0.15 }}
                transition={{ delay: 0.35, duration: 0.85, ease: "easeInOut" }}
                style={{ transformOrigin: "right center" }}
                className={`absolute inset-0 rounded-t-3xl border-4 border-b-0 shadow-inner ${
                  isAdmin
                    ? "bg-slate-700 border-slate-500"
                    : "bg-teal-600 border-teal-700"
                }`}
              >
                <div
                  className={`absolute left-3 top-1/2 w-2 h-2 rounded-full ${
                    isAdmin ? "bg-cyan-300" : "bg-amber-300"
                  }`}
                />
              </motion.div>
            </div>
          </div>

          {/* Teks Sambutan */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.5 }}
            className="text-center mt-6 space-y-1.5"
          >
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              {isAdmin ? "Selamat Bertugas, " : "Selamat Datang, "}
              <span className={isAdmin ? "text-cyan-400" : "text-teal-600"}>
                {name}
              </span>
            </h2>
            <p
              className={`text-xs font-semibold ${
                isAdmin ? "text-slate-400" : "text-slate-500"
              }`}
            >
              {isAdmin
                ? "Memasuki Ruang Kontrol Klinik JagaRaga..."
                : "Memasuki Ruang Layanan Pasien JagaRaga..."}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
