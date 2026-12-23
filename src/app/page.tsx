"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  CalendarPlus,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Armchair,
  Stethoscope,
  XCircle,
  Bell,
  FileText,
  User,
  RefreshCw,
  ChevronRight,
  X,
  Trash2,
} from "lucide-react";

import { toast } from "sonner";
import Navbar from "@/components/layout/Navbar";
import EmergencyIgdModal from "@/components/emergency/EmergencyIgdModal";
import { soundFX } from "@/lib/multimedia/sound";
import RoleEntrySplash from "@/components/layout/RoleEntrySplash";

interface AppointmentItem {
  id: number;
  bookingCode: string;
  queueNumber: number | null;
  status: string;
  bookingMode: string;
  complaint: string | null;
  diagnosis?: string | null;
  diagnosisNotes?: string | null;
  appointmentDate: string;
  doctor?: {
    name: string;
    specialty?: string;
    specialization?: string;
    polyclinic?: { name: string };
  };
  polyclinic?: { name: string; code?: string };
}

interface UserProfile {
  id?: number;
  userId?: number;
  name: string;
  email: string;
  role: string;
  phone?: string | null;
}

export default function PatientDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"ACTIVE" | "HISTORY">("ACTIVE");
  const [muted, setMuted] = useState(false);
  const [isIgdOpen, setIsIgdOpen] = useState(false);
  const [submittingIgd, setSubmittingIgd] = useState(false);

  // Filter khusus tab Riwayat & Batal
  const [historyStatusFilter, setHistoryStatusFilter] = useState<
    "ALL" | "DONE" | "CANCELLED"
  >("ALL");
  const [historyPolyFilter, setHistoryPolyFilter] = useState<string>("ALL");

  // State Banner & Modal Detail Notifikasi
  const [showNotifBanner, setShowNotifBanner] = useState(true);
  const [selectedNotif, setSelectedNotif] = useState<AppointmentItem | null>(
    null
  );

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/appointments", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setAppointments(data.appointments || data || []);
      }
    } catch {
      toast.error("Gagal memuat data antrean.");
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        const meRes = await fetch("/api/auth/me");
        if (!meRes.ok) {
          router.push("/login");
          return;
        }
        const meData = await meRes.json();
        if (meData.user?.role === "ADMIN") {
          router.push("/admin");
          return;
        }
        setUser(meData.user);
        await loadData();
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [router, loadData]);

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
        body: JSON.stringify({ bookingMode: "EMERGENCY", complaint }),
      });
      if (res.ok) {
        soundFX.playSuccessChime();
        toast.success("Sinyal Darurat IGD berhasil dikirim!");
        setIsIgdOpen(false);
        await loadData();
      } else {
        const err = await res.json();
        toast.error(err.error || "Gagal mengirim permintaan IGD.");
      }
    } finally {
      setSubmittingIgd(false);
    }
  };

  const handleCancelByPatient = async (id: number) => {
    try {
      const res = await fetch(`/api/appointments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "BATAL",
          diagnosisNotes: "[DIBATALKAN] Dibatalkan mandiri oleh pasien",
        }),
      });
      if (res.ok) {
        toast.success("Antrean berhasil dibatalkan.");
        await loadData();
      }
    } catch {
      toast.error("Gagal membatalkan antrean.");
    }
  };

    const handleDeleteHistory = async (id: number, bookingCode: string) => {
    const confirmed = window.confirm(
      `Hapus riwayat kunjungan ${bookingCode}? Data yang dihapus tidak dapat dikembalikan.`
    );
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/appointments/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal menghapus riwayat.");
        return;
      }
      toast.success("Riwayat kunjungan berhasil dihapus.");
      if (selectedNotif?.id === id) setSelectedNotif(null);
      await loadData();
    } catch {
      toast.error("Terjadi kesalahan jaringan saat menghapus riwayat.");
    }
  };


  const isWaitingStatus = (status: string) =>
    status === "TERDAFTAR" || status === "MENUNGGU";

  const isCompletedStatus = (status: string) =>
    status === "SELESAI_DIPERIKSA" || status === "SELESAI";

  const getPolyName = (item: AppointmentItem) =>
    item.polyclinic?.name || item.doctor?.polyclinic?.name || "Poli Umum";

  const getStatusLabel = (status: string) => {
    if (isCompletedStatus(status)) return "SELESAI";
    if (status === "BATAL") return "BATAL";
    return status;
  };

  const activeList = appointments.filter((a) => isWaitingStatus(a.status));
  const completedList = appointments.filter((a) => isCompletedStatus(a.status));
  const historyList = appointments.filter((a) => !isWaitingStatus(a.status));

  // Daftar poli unik dari riwayat pasien
  const historyPolyclinics = Array.from(
    new Set(
      historyList.map((item) =>
        item.bookingMode === "EMERGENCY" ? "IGD" : getPolyName(item)
      )
    )
  );

  // Terapkan filter status & poli khusus tab Riwayat & Batal
  const filteredHistoryList = historyList.filter((item) => {
    if (historyStatusFilter === "DONE" && !isCompletedStatus(item.status)) {
      return false;
    }
    if (historyStatusFilter === "CANCELLED" && item.status !== "BATAL") {
      return false;
    }
    if (historyPolyFilter !== "ALL") {
      const label =
        item.bookingMode === "EMERGENCY" ? "IGD" : getPolyName(item);
      if (label !== historyPolyFilter) return false;
    }
    return true;
  });

  // Ambil notifikasi selesai terbaru yang punya catatan dokter
  const latestCompleted = completedList
    .filter((a) => Boolean(a.diagnosisNotes || a.diagnosis))
    .sort((a, b) => b.id - a.id)
    .slice(0, 2);

  // Ambil notifikasi pembatalan dari Admin yang punya alasan
  const adminCancelledNotifs = appointments
    .filter((a) => {
      const note = (a.diagnosisNotes || a.diagnosis || "").toLowerCase();
      return a.status === "BATAL" && !note.includes("mandiri oleh pasien");
    })
    .sort((a, b) => {
      const aHasNote = Boolean(a.diagnosisNotes || a.diagnosis);
      const bHasNote = Boolean(b.diagnosisNotes || b.diagnosis);
      if (aHasNote && !bHasNote) return -1;
      if (!aHasNote && bHasNote) return 1;
      return b.id - a.id;
    })
    .slice(0, 2);

  const hasAnyBanner =
    showNotifBanner &&
    (latestCompleted.length > 0 || adminCancelledNotifs.length > 0);

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-9 h-9 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const medicalRecordNumber = String(user.id ?? user.userId ?? 0).padStart(
    4,
    "0"
  );
  const displayedList =
    activeTab === "ACTIVE" ? activeList : filteredHistoryList;

  return (
    <div className="min-h-screen bg-slate-50/70 pb-16">
      <RoleEntrySplash role="PASIEN" name={user.name} />
      <Navbar
        userRole={user.role}
        muted={muted}
        onToggleMute={handleToggleMute}
        onOpenIgd={() => setIsIgdOpen(true)}
        onLogout={handleLogout}
      />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-7 space-y-6">
        {/* Header Sambutan Pasien */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Halo, {user.name}
            </h1>
            <p className="text-sm text-slate-500">
              Pantau tiket antrean, catatan dokter, dan riwayat pemeriksaan Anda
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={loadData}
              className="px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Muat Ulang
            </button>
            <Link
              href="/booking"
              className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-teal-200 transition"
            >
              <CalendarPlus className="w-4 h-4" />
              Buat Janji Temu
            </Link>
          </div>
        </div>

        {/* Kartu Ringkasan Pasien */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500 flex items-center gap-1">
              <User className="w-3.5 h-3.5" /> No. Rekam Medis
            </p>
            <p className="text-lg font-extrabold text-slate-900 mt-1 font-mono">
              RM-{medicalRecordNumber}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-amber-200/80 p-4 shadow-sm">
            <p className="text-xs font-medium text-amber-700 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Antrean Aktif
            </p>
            <p className="text-2xl font-extrabold text-amber-600 mt-1">
              {activeList.length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-teal-200/80 p-4 shadow-sm">
            <p className="text-xs font-medium text-teal-700 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Selesai Diperiksa
            </p>
            <p className="text-2xl font-extrabold text-teal-600 mt-1">
              {completedList.length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">
              Kontak Terdaftar
            </p>
            <p className="text-sm font-bold text-slate-800 mt-2 truncate">
              {user.phone || "Belum diisi"}
            </p>
          </div>
        </div>

        {/* Banner Notifikasi Compact & Bisa Ditutup */}
        {hasAnyBanner && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-sm space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-1.5 text-slate-800 font-bold text-xs">
                <Bell className="w-3.5 h-3.5 text-teal-600" />
                Pemberitahuan Terbaru dari Klinik
              </div>
              <button
                type="button"
                onClick={() => setShowNotifBanner(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition"
                title="Sembunyikan pemberitahuan"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {/* Kartu Kunjungan Selesai */}
              {latestCompleted.map((notif) => {
                const note = (
                  notif.diagnosisNotes ||
                  notif.diagnosis ||
                  ""
                ).trim();
                return (
                  <button
                    key={`done-${notif.id}`}
                    type="button"
                    onClick={() => setSelectedNotif(notif)}
                    className="text-left bg-teal-50/70 hover:bg-teal-50 rounded-xl border border-teal-200/80 p-3 text-xs flex items-center justify-between gap-3 transition group"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 font-bold text-teal-900">
                        <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        <span className="truncate">
                          {notif.bookingCode} — {getPolyName(notif)}
                        </span>
                      </div>
                      <p className="text-teal-700 line-clamp-1 font-medium">
                        {note}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-teal-500 shrink-0 group-hover:translate-x-0.5 transition" />
                  </button>
                );
              })}

              {/* Kartu Pembatalan Admin */}
              {adminCancelledNotifs.map((notif) => {
                const note = notif.diagnosisNotes || notif.diagnosis || "";
                const cleanReason = note
                  ? note.replace("[DIBATALKAN]", "").trim()
                  : "Antrean dibatalkan oleh Admin Klinik.";
                return (
                  <button
                    key={`cancel-${notif.id}`}
                    type="button"
                    onClick={() => setSelectedNotif(notif)}
                    className="text-left bg-rose-50/70 hover:bg-rose-50 rounded-xl border border-rose-200/80 p-3 text-xs flex items-center justify-between gap-3 transition group"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 font-bold text-rose-900">
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        <span className="truncate">
                          {notif.bookingCode} — {getPolyName(notif)}
                        </span>
                      </div>
                      <p className="text-rose-700 line-clamp-1 font-medium">
                        {cleanReason}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-rose-500 shrink-0 group-hover:translate-x-0.5 transition" />
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Switcher Tab: Aktif vs Riwayat */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab("ACTIVE")}
              className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition ${
                activeTab === "ACTIVE"
                  ? "bg-teal-600 text-white shadow-sm"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
              }`}
            >
              <Armchair className="w-4 h-4" />
              Tiket Aktif ({activeList.length})
            </button>
            <button
              onClick={() => setActiveTab("HISTORY")}
              className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition ${
                activeTab === "HISTORY"
                  ? "bg-teal-600 text-white shadow-sm"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
              }`}
            >
              <FileText className="w-4 h-4" />
              Riwayat & Batal ({historyList.length})
            </button>
          </div>

          {!showNotifBanner &&
            (latestCompleted.length > 0 || adminCancelledNotifs.length > 0) && (
              <button
                type="button"
                onClick={() => setShowNotifBanner(true)}
                className="text-xs font-semibold text-teal-600 hover:text-teal-700 flex items-center gap-1"
              >
                <Bell className="w-3.5 h-3.5" /> Tampilkan Info
              </button>
            )}
        </div>

        {/* Baris Filter Khusus Tab Riwayat & Batal */}
        {activeTab === "HISTORY" && historyList.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            {/* Filter Status: Semua / Selesai / Batal */}
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: "ALL", label: "Semua" },
                { key: "DONE", label: "Selesai" },
                { key: "CANCELLED", label: "Batal" },
              ].map((st) => (
                <button
                  key={st.key}
                  type="button"
                  onClick={() =>
                    setHistoryStatusFilter(
                      st.key as "ALL" | "DONE" | "CANCELLED"
                    )
                  }
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                    historyStatusFilter === st.key
                      ? st.key === "DONE"
                        ? "bg-teal-600 text-white shadow-sm"
                        : st.key === "CANCELLED"
                        ? "bg-rose-600 text-white shadow-sm"
                        : "bg-slate-900 text-white shadow-sm"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {/* Filter Poliklinik */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setHistoryPolyFilter("ALL")}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                  historyPolyFilter === "ALL"
                    ? "bg-teal-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                Semua Poli
              </button>
              {historyPolyclinics.map((poly) => (
                <button
                  key={poly}
                  type="button"
                  onClick={() => setHistoryPolyFilter(poly)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                    historyPolyFilter === poly
                      ? poly === "IGD"
                        ? "bg-rose-600 text-white shadow-sm"
                        : "bg-teal-600 text-white shadow-sm"
                      : poly === "IGD"
                      ? "bg-rose-50 text-rose-700 hover:bg-rose-100"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {poly === "IGD" ? "IGD Darurat" : poly}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Grid Kartu Antrean Pasien */}
        {displayedList.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-slate-300 py-14 text-center space-y-3">
            <Armchair className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-500">
              {activeTab === "ACTIVE"
                ? "Belum ada tiket antrean aktif saat ini."
                : historyList.length === 0
                ? "Belum ada riwayat pemeriksaan atau pembatalan."
                : "Tidak ada riwayat yang cocok dengan filter ini."}
            </p>
            {activeTab === "ACTIVE" ? (
              <Link
                href="/booking"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 transition"
              >
                <CalendarPlus className="w-4 h-4" /> Daftar Sekarang
              </Link>
            ) : (
              historyList.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setHistoryStatusFilter("ALL");
                    setHistoryPolyFilter("ALL");
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition"
                >
                  Reset Filter
                </button>
              )
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayedList.map((item) => {
              const isEmergency = item.bookingMode === "EMERGENCY";
              const isActive = isWaitingStatus(item.status);
              const isDone = isCompletedStatus(item.status);
              const isCancelled = item.status === "BATAL";
              const note = item.diagnosisNotes || item.diagnosis || "";

              return (
                <motion.div
                  layout
                  key={item.id}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className={`rounded-3xl border p-5 shadow-sm flex flex-col justify-between gap-4 transition ${
                    isEmergency && isActive
                      ? "bg-rose-50/70 border-rose-300 ring-1 ring-rose-200"
                      : isDone
                      ? "bg-teal-50/40 border-teal-200"
                      : isCancelled
                      ? "bg-slate-50 border-slate-200"
                      : "bg-white border-slate-200/90 hover:border-teal-300"
                  }`}
                >
                  {/* Atas: Kursi & Status */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-12 h-12 rounded-2xl flex flex-col items-center justify-center font-extrabold shadow-sm ${
                          isEmergency
                            ? "bg-rose-600 text-white"
                            : isDone
                            ? "bg-teal-600 text-white"
                            : isCancelled
                            ? "bg-slate-300 text-slate-600"
                            : "bg-amber-400 text-amber-950"
                        }`}
                      >
                        {isEmergency ? (
                          <AlertTriangle className="w-5 h-5" />
                        ) : (
                          <>
                            <Armchair className="w-4 h-4 -mb-0.5" />
                            <span className="text-xs leading-none">
                              #{item.queueNumber ?? "-"}
                            </span>
                          </>
                        )}
                      </div>
                      <div>
                        <div className="font-mono text-xs font-extrabold text-slate-900">
                          {item.bookingCode}
                        </div>
                        <div className="text-[11px] font-semibold text-slate-500">
                          {isEmergency ? "Jalur Darurat IGD" : getPolyName(item)}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                        isDone
                          ? "bg-teal-100 text-teal-700"
                          : isCancelled
                          ? "bg-rose-100 text-rose-700"
                          : isEmergency
                          ? "bg-rose-200 text-rose-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {getStatusLabel(item.status)}
                    </span>
                  </div>

                  {/* Tengah: Dokter, Keluhan, Catatan Dokter / Alasan Batal */}
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center gap-2 text-slate-700 font-semibold">
                      <Stethoscope className="w-3.5 h-3.5 text-slate-400" />
                      <span>{item.doctor?.name || "Dokter Jaga"}</span>
                    </div>
                    <div className="bg-white/80 rounded-xl border border-slate-200/70 p-2.5 text-slate-600 line-clamp-2">
                      {item.complaint || "Konsultasi rawat jalan"}
                    </div>

                    {note && (
                      <button
                        type="button"
                        onClick={() => setSelectedNotif(item)}
                        className={`w-full text-left rounded-xl p-2.5 border text-[11px] font-medium transition ${
                          isCancelled
                            ? "bg-rose-50 hover:bg-rose-100/70 border-rose-200 text-rose-700"
                            : "bg-teal-50 hover:bg-teal-100/70 border-teal-200 text-teal-800"
                        }`}
                      >
                        <strong className="block mb-0.5">
                          {isCancelled
                            ? "Informasi Pembatalan:"
                            : "Catatan Dokter:"}
                        </strong>
                        <span className="line-clamp-2">
                          {note.replace("[DIBATALKAN]", "").trim()}
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Bawah: Tombol Batal Mandiri jika masih aktif */}
                  {isActive && (
                    <button
                      onClick={() => handleCancelByPatient(item.id)}
                      className="w-full py-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-rose-600 hover:border-rose-200 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      <XCircle className="w-4 h-4" />
                      Batalkan Antrean
                    </button>
                  )}
                  {/* Bawah: Tombol Batal Mandiri jika masih aktif, atau Hapus jika sudah selesai/batal */}
                  {isActive ? (
                    <button
                      onClick={() => handleCancelByPatient(item.id)}
                      className="w-full py-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-rose-600 hover:border-rose-200 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      <XCircle className="w-4 h-4" />
                      Batalkan Antrean
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        handleDeleteHistory(item.id, item.bookingCode)
                      }
                      className="w-full py-2 rounded-xl border border-slate-200/80 bg-white/70 text-slate-400 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50/50 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus Riwayat
                    </button>
                  )}

                </motion.div>
              );
            })}
          </div>
        )}
      </main>

      {/* Modal Detail Notifikasi (Selesai maupun Batal) */}
      {selectedNotif && (
        <div
          onClick={() => setSelectedNotif(null)}
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                    isCompletedStatus(selectedNotif.status)
                      ? "bg-teal-100 text-teal-600"
                      : "bg-rose-100 text-rose-600"
                  }`}
                >
                  {isCompletedStatus(selectedNotif.status) ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    {isCompletedStatus(selectedNotif.status)
                      ? "Hasil & Catatan Dokter"
                      : "Detail Pembatalan"}
                  </h3>
                  <p className="text-xs font-mono font-semibold text-slate-500 mt-0.5">
                    {selectedNotif.bookingCode}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNotif(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 rounded-2xl p-3.5 border border-slate-200/70">
                <div>
                  <span className="text-slate-400 block">Poliklinik</span>
                  <span className="font-bold text-slate-800">
                    {getPolyName(selectedNotif)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Dokter</span>
                  <span className="font-bold text-slate-800">
                    {selectedNotif.doctor?.name || "Dokter Jaga"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Nomor Kursi</span>
                  <span className="font-bold text-slate-800">
                    {selectedNotif.bookingMode === "EMERGENCY"
                      ? "IGD Darurat"
                      : `#${selectedNotif.queueNumber ?? "-"}`}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Keluhan Awal</span>
                  <span className="font-semibold text-slate-700">
                    {selectedNotif.complaint || "Konsultasi rawat jalan"}
                  </span>
                </div>
              </div>

              <div
                className={`border rounded-2xl p-4 space-y-1 ${
                  isCompletedStatus(selectedNotif.status)
                    ? "bg-teal-50 border-teal-200"
                    : "bg-rose-50 border-rose-200"
                }`}
              >
                <span
                  className={`text-[11px] font-extrabold uppercase tracking-wide block ${
                    isCompletedStatus(selectedNotif.status)
                      ? "text-teal-800"
                      : "text-rose-800"
                  }`}
                >
                  {isCompletedStatus(selectedNotif.status)
                    ? "Catatan Pemeriksaan / Pesan Dokter"
                    : "Alasan Pembatalan dari Admin"}
                </span>
                <p
                  className={`text-sm font-semibold leading-relaxed ${
                    isCompletedStatus(selectedNotif.status)
                      ? "text-teal-700"
                      : "text-rose-700"
                  }`}
                >
                  {selectedNotif.diagnosisNotes || selectedNotif.diagnosis
                    ? (selectedNotif.diagnosisNotes || selectedNotif.diagnosis)!
                        .replace("[DIBATALKAN]", "")
                        .trim()
                    : "Tidak ada catatan tambahan dari klinik."}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSelectedNotif(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 transition"
              >
                Tutup
              </button>
              <Link
                href="/booking"
                onClick={() => setSelectedNotif(null)}
                className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5 transition"
              >
                <CalendarPlus className="w-4 h-4" />
                {isCompletedStatus(selectedNotif.status)
                  ? "Jadwalkan Kontrol"
                  : "Buat Janji Ulang"}
              </Link>
            </div>
          </motion.div>
        </div>
      )}

      <EmergencyIgdModal
        isOpen={isIgdOpen}
        submitting={submittingIgd}
        onClose={() => setIsIgdOpen(false)}
        onSubmit={handleEmergencySubmit}
      />
    </div>
  );
}
