"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle } from "lucide-react";

interface EmergencyIgdModalProps {
  isOpen: boolean;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (complaint: string) => Promise<void>;
}

export default function EmergencyIgdModal({
  isOpen,
  submitting,
  onClose,
  onSubmit,
}: EmergencyIgdModalProps) {
  const [complaint, setComplaint] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(complaint);
    setComplaint("");
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.92, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.92, y: 12 }}
            className="w-full max-w-md bg-white rounded-3xl shadow-2xl border-2 border-rose-500 overflow-hidden"
          >
            <div className="bg-rose-600 text-white p-5 flex items-center gap-3">
              <AlertTriangle className="w-7 h-7 shrink-0" />
              <div>
                <h2 className="font-extrabold text-lg">Jalur Cepat Darurat (IGD)</h2>
                <p className="text-xs text-rose-100">
                  Tanpa pilih kursi — langsung diteruskan ke Tim Dokter Jaga IGD
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Kondisi / Keluhan Darurat Pasien
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Contoh: Sesak napas mendadak, nyeri dada, atau kecelakaan ringan..."
                  value={complaint}
                  onChange={(e) => setComplaint(e.target.value)}
                  className="w-full p-3 rounded-xl border border-rose-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold shadow-md shadow-rose-200"
                >
                  {submitting ? "Mengirim..." : "Kirim Sinyal Prioritas IGD"}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
