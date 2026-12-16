"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  CalendarPlus,
  ShieldCheck,
  CreditCard,
  History,
  Ticket,
  Stethoscope,
  Clock,
  FileText,
  ArrowRight,
  UserCheck,
  Phone,
} from "lucide-react";
import { toast } from "sonner";
import { AppointmentData } from "@/types/clinic";
import { soundFX } from "@/lib/multimedia/sound";
import Navbar from "@/components/layout/Navbar";
import AppointmentTicketCard from "@/components/tickets/AppointmentTicketCard";
import EmergencyIgdModal from "@/components/emergency/EmergencyIgdModal";

interface UserProfile {
  id: number;
  name: string;
  email: string;
  role: string;
  phone?: string;
}

export default function PatientDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [appointments, setAppointments] = useState<AppointmentData[]>([]);
  const [loading, setLoading] = useState(true);
  const [muted, setMuted] = useState(false);
  const [isIgdOpen, setIsIgdOpen] = useState(false);
  const [submittingIgd, setSubmittingIgd] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const meRes = await fetch("/api/auth/me");
      if (!meRes.ok) {
        router.push("/login");
        return;
      }
      const meData = await meRes.json();
      if (meData.user.role === "ADMIN") {
        router.push("/admin");
        return;
      }
      setUser(meData.user);

      const appRes = await fetch("/api/appointments");
      if (appRes.ok) {
        const appData = await appRes.json();
        setAppointments(appData.appointments || []);
      }
    } catch {
      toast.error("Gagal memuat informasi pasien.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundFX.isMuted = next;
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  const handleEmergencySubmit = async (complaint: string) => {
    setSubmittingIgd(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingMode: "EMERGENCY",
          complaint,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal mengirim sinyal darurat IGD.");
        return;
      }
      soundFX.playSuccessChime();
      toast.success("Sinyal Darurat IGD berhasil dikirim ke tim dokter jaga!");
      setIsIgdOpen(false);
      fetchData();
    } catch {
      toast.error("Koneksi jaringan bermasalah.");
    } finally {
      setSubmittingIgd(false);
    }
  };

  const handleCancelAppointment = async (id: number) => {
    if (!confirm("Yakin ingin membatalkan antrean ini?")) return;
    try {
      const res = await fetch(`/api/appointments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "BATAL" }),
      });
      if (!res.ok) {
        toast.error("Gagal membatalkan antrean.");
        return;
      }
      toast.success("Antrean berhasil dibatalkan.");
      fetchData();
    } catch {
      toast.error("Terjadi kesalahan jaringan.");
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-9 h-9 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const activeAppointments = appointments.filter(
    (a) => a.status === "TERDAFTAR"
  );
  const historyAppointments = appointments.filter(
    (a) => a.status === "SELESAI_DIPERIKSA" || a.status === "BATAL"
  );

  const medicalRecordNo = `RM-${String(user.id).padStart(6, "0")}`;
  const bpjsNumber = `0002489${String(user.id).padStart(6, "0")}`;

  return (
    <div className="min-h-screen bg-slate-50/70 pb-16">
      <Navbar
        userRole={user.role}
        muted={muted}
        onToggleMute={handleToggleMute}
        onOpenIgd={() => setIsIgdOpen(true)}
        onLogout={handleLogout}
      />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-7 space-y-6">
        {/* Banner Sambutan & Tombol Utama ke Halaman Janji Temu */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-linear-to-r from-teal-700 via-teal-600 to-cyan-600 rounded-3xl p-6 sm:p-8 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-6"
        >
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/15 px-3 py-1 rounded-full">
              <UserCheck className="w-3.5 h-3.5" /> Portal Kesehatan Pasien
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Selamat Datang, {user.name}
            </h1>
            <p className="text-sm text-teal-50 max-w-xl">
              Pantau status kepesertaan kesehatan, tiket antrean aktif, dan riwayat hasil konsultasi medis Anda di satu tempat.
            </p>
          </div>

          <Link
            href="/booking"
            className="shrink-0 inline-flex items-center justify-center gap-2.5 bg-white text-teal-700 hover:bg-teal-50 font-bold text-sm px-6 py-3.5 rounded-2xl shadow-lg transition transform hover:-translate-y-0.5"
          >
            <CalendarPlus className="w-5 h-5 text-teal-600" />
            Buat Janji Temu / Konsul
            <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>

        {/* Grid Informasi Pasien & Kepesertaan BPJS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Kartu Identitas Rekam Medis */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Identitas Pasien
                </span>
                <span className="text-xs font-bold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-lg">
                  {medicalRecordNo}
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-900">{user.name}</h2>
              <p className="text-xs text-slate-500 mt-0.5">{user.email}</p>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                {user.phone || "Belum diatur"}
              </span>
              <span className="text-emerald-600 font-semibold">Terverifikasi</span>
            </div>
          </div>

          {/* Kartu Informasi BPJS Kesehatan */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-emerald-600" /> Kepesertaan BPJS
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                  <ShieldCheck className="w-3.5 h-3.5" /> AKTIF
                </span>
              </div>
              <p className="text-xs text-slate-500">Nomor Kartu JKN-KIS</p>
              <p className="text-base font-mono font-bold text-slate-900 tracking-wide mt-0.5">
                {bpjsNumber}
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">Faskes Tingkat I:</span>
              <span className="font-semibold text-slate-800">Klinik Utama JagaRaga</span>
            </div>
          </div>

          {/* Kartu Statistik Kunjungan */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Ringkasan Layanan
              </span>
              <div className="grid grid-cols-2 gap-3 mt-3">
                <div className="p-3 rounded-2xl bg-teal-50/70 border border-teal-100">
                  <p className="text-2xl font-extrabold text-teal-700">
                    {activeAppointments.length}
                  </p>
                  <p className="text-xs font-medium text-teal-800 mt-0.5">Antrean Aktif</p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/60">
                  <p className="text-2xl font-extrabold text-slate-800">
                    {historyAppointments.filter((h) => h.status === "SELESAI_DIPERIKSA").length}
                  </p>
                  <p className="text-xs font-medium text-slate-600 mt-0.5">Selesai Periksa</p>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
              <span>Metode Penjaminan</span>
              <span className="font-semibold text-slate-700">BPJS / Umum Mandiri</span>
            </div>
          </div>
        </div>

        {/* Bagian Antrean Aktif */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Ticket className="w-5 h-5 text-teal-600" />
              Tiket Antrean Aktif ({activeAppointments.length})
            </h2>
            {activeAppointments.length > 0 && (
              <Link href="/booking" className="text-xs font-bold text-teal-600 hover:underline">
                + Tambah Jadwal Lain
              </Link>
            )}
          </div>

          {activeAppointments.length === 0 ? (
            <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-8 text-center">
              <Stethoscope className="w-9 h-9 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700">
                Belum ada jadwal konsultasi yang sedang aktif
              </p>
              <p className="text-xs text-slate-400 mt-1 mb-4">
                Silakan buat janji temu untuk memilih poli, dokter, dan kursi ruang tunggu.
              </p>
              <Link
                href="/booking"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition"
              >
                <CalendarPlus className="w-4 h-4" />
                Pesan Kursi Konsultasi Sekarang
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {activeAppointments.map((app) => (
                <AppointmentTicketCard
                  key={app.id}
                  appointment={app}
                  onCancel={handleCancelAppointment}
                />
              ))}
            </div>
          )}
        </section>

        {/* Bagian Riwayat Kunjungan & Diagnosis */}
        <section className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <History className="w-5 h-5 text-teal-600" />
              Riwayat Temu & Catatan Medis
            </h2>
            <span className="text-xs text-slate-400">
              {historyAppointments.length} catatan tersimpan
            </span>
          </div>

          {historyAppointments.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              Riwayat pemeriksaan dan catatan diagnosis dokter akan muncul di sini setelah sesi konsultasi selesai.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {historyAppointments.map((item) => {
                const itemAny = item as unknown as Record<string, unknown>;
                const seatNum = (itemAny.queueNumber ?? itemAny.seatNumber ?? "-") as string | number;
                const code = (itemAny.bookingCode ?? itemAny.queueCode ?? `#${item.id}`) as string;

                return (
                  <div
                    key={item.id}
                    className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-slate-900">
                          {item.doctor.name}
                        </span>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-teal-50 text-teal-700">
                          {item.doctor.polyclinic.name}
                        </span>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                            item.status === "SELESAI_DIPERIKSA"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {item.status === "SELESAI_DIPERIKSA" ? "Selesai" : "Dibatalkan"}
                        </span>
                      </div>

                      <p className="text-xs text-slate-500 flex items-center gap-3">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {new Date(item.appointmentDate).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })}{" "}
                          • Kursi #{seatNum}
                        </span>
                      </p>

                      {item.diagnosisNotes && (
                        <div className="mt-1.5 flex items-start gap-1.5 text-xs bg-slate-50 p-2.5 rounded-xl text-slate-700 border border-slate-200/60">
                          <FileText className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" />
                          <span>
                            <strong>Catatan Dokter:</strong> {item.diagnosisNotes}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-xs font-mono font-bold text-slate-400">
                        {code}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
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
