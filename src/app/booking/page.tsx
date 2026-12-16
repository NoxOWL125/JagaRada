"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { PolyclinicData } from "@/types/clinic";
import { soundFX } from "@/lib/multimedia/sound";
import Navbar from "@/components/layout/Navbar";
import PolyclinicSelector from "@/components/booking/PolyclinicSelector";
import DoctorSelector from "@/components/booking/DoctorSelector";
import WaitingRoomSeats from "@/components/booking/WaitingRoomSeats";
import EmergencyIgdModal from "@/components/emergency/EmergencyIgdModal";

export default function BookingPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ id: number; name: string; email: string; role: string } | null>(null);
  const [polyclinics, setPolyclinics] = useState<PolyclinicData[]>([]);
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedPolyId, setSelectedPolyId] = useState<number | undefined>(undefined);
  const [selectedDoctorId, setSelectedDoctorId] = useState<number | undefined>(undefined);
  const [selectedSeat, setSelectedSeat] = useState<number | null>(null);
  const [complaint, setComplaint] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [muted, setMuted] = useState(false);
  const [isIgdOpen, setIsIgdOpen] = useState(false);
  const [submittingIgd, setSubmittingIgd] = useState(false);

  const loadClinicData = useCallback(async (targetDate: string) => {
    try {
      const res = await fetch(`/api/clinic?date=${targetDate}`);
      if (res.ok) {
        const data = await res.json();
        setPolyclinics(data.polyclinics || []);
      }
    } catch {
      toast.error("Gagal memuat jadwal klinik.");
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      const meRes = await fetch("/api/auth/me");
      if (!meRes.ok) {
        router.push("/login");
        return;
      }
      const meData = await meRes.json();
      setUser(meData.user);
      await loadClinicData(date);
      setLoading(false);
    };
    init();
  }, [router, date, loadClinicData]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundFX.isMuted = next;
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  const handleEmergencySubmit = async (igdComplaint: string) => {
    setSubmittingIgd(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingMode: "EMERGENCY",
          complaint: igdComplaint,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal mengirim sinyal darurat IGD.");
        return;
      }
      soundFX.playSuccessChime();
      toast.success("Sinyal Darurat IGD berhasil dikirim!");
      setIsIgdOpen(false);
      router.push("/");
    } catch {
      toast.error("Terjadi kesalahan koneksi.");
    } finally {
      setSubmittingIgd(false);
    }
  };

  const activePoly = polyclinics.find((p) => p.id === selectedPolyId) || null;
  const activeDoctor =
    activePoly?.doctors.find((d) => d.id === selectedDoctorId) || null;
  const seats = activeDoctor?.seats || [];

  const handleSelectPoly = (polyId: number) => {
    setSelectedPolyId(polyId);
    setSelectedDoctorId(undefined);
    setSelectedSeat(null);
    setStep(2);
  };

  const handleSelectDoctor = (docId: number) => {
    setSelectedDoctorId(docId);
    setSelectedSeat(null);
    setStep(3);
  };

  const handleSubmitBooking = async (mode: "MANUAL" | "QUICK") => {
    if (!selectedDoctorId) return;
    if (mode === "MANUAL" && !selectedSeat) {
      toast.warning("Pilih nomor kursi terlebih dahulu.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
          doctorId: selectedDoctorId,
          appointmentDate: date,
          selectedSeat: mode === "MANUAL" ? selectedSeat : undefined,
          bookingMode: mode,
          complaint: complaint.trim() || "Konsultasi rawat jalan",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal membuat janji temu.");
        return;
      }

      soundFX.playSuccessChime();
      toast.success("Berhasil! Tiket antrean Anda sudah terbit.");
      router.push("/");
    } catch {
      toast.error("Terjadi kesalahan koneksi.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-9 h-9 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/70 pb-16">
      <Navbar
        userRole={user.role}
        muted={muted}
        onToggleMute={handleToggleMute}
        onOpenIgd={() => setIsIgdOpen(true)}
        onLogout={handleLogout}
      />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Header & Stepper */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 transition"
              title="Kembali ke Beranda"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">
                Pendaftaran Janji Temu
              </h1>
              <p className="text-xs text-slate-500">
                Pilih poli, dokter, dan kursi tunggu dalam 3 langkah ringan
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-white px-3 py-2 rounded-2xl border border-slate-200/80 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setStep(1)}
              className={`px-2.5 py-1 rounded-lg transition ${
                step === 1 ? "bg-teal-600 text-white" : "text-teal-700 hover:bg-teal-50"
              }`}
            >
              1. Poli
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
            <button
              type="button"
              disabled={!selectedPolyId}
              onClick={() => setStep(2)}
              className={`px-2.5 py-1 rounded-lg transition disabled:opacity-40 ${
                step === 2 ? "bg-teal-600 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              2. Dokter
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
            <button
              type="button"
              disabled={!selectedDoctorId}
              onClick={() => setStep(3)}
              className={`px-2.5 py-1 rounded-lg transition disabled:opacity-40 ${
                step === 3 ? "bg-teal-600 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              3. Kursi Tunggu
            </button>
          </div>
        </div>

        {/* Wizard 3 Langkah (Transisi Mode Hemat) */}
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <PolyclinicSelector
                polyclinics={polyclinics}
                selectedPolyId={selectedPolyId}
                selectedDate={date}
                onSelectPoly={handleSelectPoly}
                onChangeDate={(newDate) => {
                  setDate(newDate);
                  loadClinicData(newDate);
                }}
              />
            </motion.div>
          )}

          {step === 2 && activePoly && (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-3"
            >
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-semibold text-teal-700 hover:underline"
                >
                  ← Ganti Tanggal atau Poliklinik
                </button>
              </div>
              <DoctorSelector
                polyName={activePoly.name}
                doctors={activePoly.doctors}
                selectedDoctorId={selectedDoctorId}
                selectedSeat={selectedSeat}
                complaint={complaint}
                submitting={submitting}
                onSelectDoctor={handleSelectDoctor}
                onChangeComplaint={setComplaint}
                onConfirmManual={() => handleSubmitBooking("MANUAL")}
              />
            </motion.div>
          )}

          {step === 3 && activePoly && activeDoctor && (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6"
            >
              <div className="lg:col-span-5">
                <DoctorSelector
                  polyName={activePoly.name}
                  doctors={[activeDoctor]}
                  selectedDoctorId={selectedDoctorId}
                  selectedSeat={selectedSeat}
                  complaint={complaint}
                  submitting={submitting}
                  onSelectDoctor={() => setStep(2)}
                  onChangeComplaint={setComplaint}
                  onConfirmManual={() => handleSubmitBooking("MANUAL")}
                />
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="mt-3 text-xs font-semibold text-teal-700 hover:underline"
                >
                  ← Pilih Dokter Lain di {activePoly.name}
                </button>
              </div>

              <div className="lg:col-span-7">
                <WaitingRoomSeats
                  seats={seats}
                  selectedSeat={selectedSeat}
                  onSelectSeat={setSelectedSeat}
                  onQuickBook={() => handleSubmitBooking("QUICK")}
                  submitting={submitting}
                  doctorName={activeDoctor.name}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <EmergencyIgdModal
        isOpen={isIgdOpen}
        submitting={submittingIgd}
        onClose={() => setIsIgdOpen(false)}
        onSubmit={handleEmergencySubmit}
      />
    </div>
  );
}
