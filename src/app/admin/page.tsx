"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ClipboardList,
  Stethoscope,
  Building2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Plus,
  Search,
  RefreshCw,
  Armchair,
  User,
  Trash2,
  X,
  FileText,
} from "lucide-react";
import { toast } from "sonner";
import Navbar from "@/components/layout/Navbar";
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
  patient?: { name: string; email: string; phone?: string | null };
  doctor?: {
    name: string;
    specialty?: string;
    specialization?: string;
    polyclinic?: { id?: number; name: string; code?: string };
  };
  polyclinic?: { id?: number; name: string; code?: string };
}

interface PolyclinicItem {
  id: number;
  name: string;
  code: string;
  description?: string | null;
}

interface DoctorItem {
  id: number;
  name: string;
  specialty?: string;
  specialization?: string;
  polyclinicId: number;
  polyclinic?: { name: string };
}

const DIAGNOSIS_TEMPLATES = [
  "Pemeriksaan selesai. Semoga lekas sembuh dan jangan lupa istirahat yang cukup.",
  "Silakan kontrol ulang 3 hari lagi jika keluhan belum membaik.",
  "Obat sudah diresepkan, diminum rutin sesuai aturan setelah makan.",
];

const CANCEL_TEMPLATES = [
  "Dokter berhalangan hadir hari ini.",
  "Pasien tidak merespons panggilan antrean.",
  "Jadwal poli ditutup sementara.",
];

export default function AdminDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ name: string; role: string } | null>(null);
  const [activeTab, setActiveTab] = useState<"QUEUE" | "MASTER">("QUEUE");
  const [loading, setLoading] = useState(true);
  const [muted, setMuted] = useState(false);

  // Data Antrean & Filter
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "ACTIVE" | "ALL" | "DONE" | "CANCELLED"
  >("ACTIVE");
  const [selectedPolyFilter, setSelectedPolyFilter] = useState<string>("ALL");

  // Modal State
  const [selectedAppt, setSelectedAppt] = useState<AppointmentItem | null>(
    null
  );
  const [diagnosisText, setDiagnosisText] = useState("");
  const [cancelAppt, setCancelAppt] = useState<AppointmentItem | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Data Master
  const [polyclinics, setPolyclinics] = useState<PolyclinicItem[]>([]);
  const [doctors, setDoctors] = useState<DoctorItem[]>([]);
  const [newPoly, setNewPoly] = useState({
    name: "",
    code: "",
    description: "",
  });
  const [newDoctor, setNewDoctor] = useState({
    name: "",
    specialty: "",
    polyclinicId: "",
  });

  const loadData = useCallback(async () => {
    try {
      const [apptRes, masterRes] = await Promise.all([
        fetch("/api/appointments", { cache: "no-store" }),
        fetch("/api/admin/master", { cache: "no-store" }),
      ]);

      if (apptRes.ok) {
        const apptData = await apptRes.json();
        setAppointments(apptData.appointments || apptData || []);
      }
      if (masterRes.ok) {
        const masterData = await masterRes.json();
        setPolyclinics(masterData.polyclinics || []);
        setDoctors(masterData.doctors || []);
      }
    } catch {
      toast.error("Gagal memuat data dashboard admin.");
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
        if (meData.user?.role !== "ADMIN") {
          toast.error("Halaman ini khusus untuk Admin Klinik.");
          router.push("/");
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

  const handleUpdateAppointment = async (
    id: number,
    status: "SELESAI_DIPERIKSA" | "BATAL",
    note?: string
  ) => {
    setUpdatingStatus(true);
    try {
      const noteToSave =
        status === "SELESAI_DIPERIKSA" && (!note || !note.trim())
          ? DIAGNOSIS_TEMPLATES[0]
          : status === "BATAL"
          ? `[DIBATALKAN] ${note?.trim() || "Antrean dibatalkan oleh Admin Klinik."}`
          : note?.trim();

      const res = await fetch(`/api/appointments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          diagnosis: noteToSave,
          diagnosisNotes: noteToSave,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Gagal memperbarui status antrean.");
        return;
      }

      soundFX.playSuccessChime();
      toast.success(
        status === "SELESAI_DIPERIKSA"
          ? "Pemeriksaan selesai! Catatan telah dikirim ke pasien."
          : "Antrean dibatalkan & alasan dikirim ke pasien."
      );
      setSelectedAppt(null);
      setCancelAppt(null);
      setDiagnosisText("");
      setCancelReason("");
      await loadData();
    } catch {
      toast.error("Terjadi kesalahan jaringan.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleDeleteAppointment = async (id: number, bookingCode: string) => {
    const confirmed = window.confirm(
      `Hapus data kunjungan ${bookingCode}? Data yang dihapus tidak dapat dikembalikan.`
    );
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/appointments/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal menghapus data.");
        return;
      }
      toast.success("Data kunjungan berhasil dihapus.");
      await loadData();
    } catch {
      toast.error("Terjadi kesalahan jaringan.");
    }
  };

  const handleAddPolyclinic = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/master", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "POLYCLINIC", ...newPoly }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal menambah poliklinik.");
        return;
      }
      toast.success("Poliklinik berhasil ditambahkan!");
      setNewPoly({ name: "", code: "", description: "" });
      await loadData();
    } catch {
      toast.error("Terjadi kesalahan jaringan.");
    }
  };

  const handleAddDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/master", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "DOCTOR", ...newDoctor }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal menambah dokter.");
        return;
      }
      toast.success("Dokter berhasil ditambahkan!");
      setNewDoctor({ name: "", specialty: "", polyclinicId: "" });
      await loadData();
    } catch {
      toast.error("Terjadi kesalahan jaringan.");
    }
  };

  const filteredAppointments = appointments
    .filter((item) => {
      // Filter Status
      if (statusFilter === "ACTIVE" && !isWaitingStatus(item.status)) {
        return false;
      }
      if (statusFilter === "DONE" && !isCompletedStatus(item.status)) {
        return false;
      }
      if (statusFilter === "CANCELLED" && item.status !== "BATAL") {
        return false;
      }

      // Filter per Poli / IGD
      if (selectedPolyFilter === "IGD") {
        if (item.bookingMode !== "EMERGENCY") return false;
      } else if (selectedPolyFilter !== "ALL") {
        const polyName = getPolyName(item);
        const polyCode = item.polyclinic?.code || "";
        if (
          polyName !== selectedPolyFilter &&
          polyCode !== selectedPolyFilter &&
          String(item.polyclinic?.id) !== selectedPolyFilter
        ) {
          return false;
        }
      }

      // Filter Search Bar
      const q = searchQuery.toLowerCase();
      if (!q) return true;
      return (
        item.bookingCode?.toLowerCase().includes(q) ||
        item.patient?.name?.toLowerCase().includes(q) ||
        getPolyName(item).toLowerCase().includes(q) ||
        item.doctor?.name?.toLowerCase().includes(q) ||
        item.complaint?.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      // IGD aktif selalu paling depan
      const aEmerg = a.bookingMode === "EMERGENCY" && isWaitingStatus(a.status);
      const bEmerg = b.bookingMode === "EMERGENCY" && isWaitingStatus(b.status);
      if (aEmerg && !bEmerg) return -1;
      if (!aEmerg && bEmerg) return 1;

      // Yang aktif/terdaftar di atas yang sudah selesai/batal
      const aActive = isWaitingStatus(a.status);
      const bActive = isWaitingStatus(b.status);
      if (aActive && !bActive) return -1;
      if (!aActive && bActive) return 1;

      // Urutkan nomor kursi dari kecil ke besar jika keduanya aktif
      if (aActive && bActive) {
        return (a.queueNumber ?? 999) - (b.queueNumber ?? 999);
      }

      return b.id - a.id;
    });

  const stats = {
    total: appointments.length,
    waiting: appointments.filter((a) => isWaitingStatus(a.status)).length,
    emergency: appointments.filter(
      (a) => a.bookingMode === "EMERGENCY" && isWaitingStatus(a.status)
    ).length,
    done: appointments.filter((a) => isCompletedStatus(a.status)).length,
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
      <RoleEntrySplash role="ADMIN" name={user.name || "Admin"} />
      <Navbar
        userRole={user.role}
        muted={muted}
        onToggleMute={handleToggleMute}
        onOpenIgd={() => {}}
        onLogout={handleLogout}
      />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-7 space-y-6">
        {/* Header Admin */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Dashboard Admin Klinik
            </h1>
            <p className="text-sm text-slate-500">
              Pantau kursi antrean, prioritas IGD, dan catatan pemeriksaan pasien
            </p>
          </div>
          <button
            onClick={loadData}
            className="px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5 transition w-fit"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Muat Ulang
          </button>
        </div>

        {/* Kartu Ringkasan Statistik */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Total Antrean</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">
              {stats.total}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-amber-200/80 p-4 shadow-sm">
            <p className="text-xs font-medium text-amber-700 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Aktif / Terdaftar
            </p>
            <p className="text-2xl font-extrabold text-amber-600 mt-1">
              {stats.waiting}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-rose-200/80 p-4 shadow-sm">
            <p className="text-xs font-medium text-rose-700 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" /> Darurat IGD Aktif
            </p>
            <p className="text-2xl font-extrabold text-rose-600 mt-1">
              {stats.emergency}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-teal-200/80 p-4 shadow-sm">
            <p className="text-xs font-medium text-teal-700 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Selesai Diperiksa
            </p>
            <p className="text-2xl font-extrabold text-teal-600 mt-1">
              {stats.done}
            </p>
          </div>
        </div>

        {/* Switcher Tab */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
          <button
            onClick={() => setActiveTab("QUEUE")}
            className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition ${
              activeTab === "QUEUE"
                ? "bg-teal-600 text-white shadow-sm"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            Denah Kursi & Antrean
          </button>
          <button
            onClick={() => setActiveTab("MASTER")}
            className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition ${
              activeTab === "MASTER"
                ? "bg-teal-600 text-white shadow-sm"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            <Building2 className="w-4 h-4" />
            Master Data Klinik
          </button>
        </div>

        {/* TAB 1: DENAH KURSI & ANTREAN */}
        {activeTab === "QUEUE" && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-5"
          >
            {/* Baris Pencarian & Filter */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    placeholder="Cari kode booking, pasien, dokter, atau keluhan..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                {/* Filter Status */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { key: "ACTIVE", label: `Aktif (${stats.waiting})` },
                    { key: "DONE", label: `Selesai (${stats.done})` },
                    { key: "CANCELLED", label: "Batal" },
                    { key: "ALL", label: "Semua" },
                  ].map((st) => (
                    <button
                      key={st.key}
                      type="button"
                      onClick={() =>
                        setStatusFilter(
                          st.key as "ACTIVE" | "ALL" | "DONE" | "CANCELLED"
                        )
                      }
                      className={`px-3 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                        statusFilter === st.key
                          ? st.key === "DONE"
                            ? "bg-teal-600 text-white shadow-sm"
                            : st.key === "CANCELLED"
                            ? "bg-rose-600 text-white shadow-sm"
                            : st.key === "ACTIVE"
                            ? "bg-amber-500 text-white shadow-sm"
                            : "bg-slate-900 text-white shadow-sm"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Filter Pill per Poliklinik */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  onClick={() => setSelectedPolyFilter("ALL")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                    selectedPolyFilter === "ALL"
                      ? "bg-teal-600 text-white shadow-sm"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  Semua Poli
                </button>
                <button
                  onClick={() => setSelectedPolyFilter("IGD")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 transition ${
                    selectedPolyFilter === "IGD"
                      ? "bg-rose-600 text-white shadow-sm"
                      : "bg-rose-50 text-rose-700 hover:bg-rose-100"
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5" /> IGD Darurat
                </button>
                {polyclinics.map((poly) => (
                  <button
                    key={poly.id}
                    onClick={() => setSelectedPolyFilter(poly.name)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                      selectedPolyFilter === poly.name
                        ? "bg-teal-600 text-white shadow-sm"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {poly.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Grid Kartu Kursi Antrean */}
            {filteredAppointments.length === 0 ? (
              <div className="bg-white rounded-3xl border border-dashed border-slate-300 py-14 text-center space-y-2">
                <Armchair className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-sm font-semibold text-slate-500">
                  Tidak ada antrean yang cocok dengan filter ini.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredAppointments.map((item) => {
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
                      {/* Bagian Atas: Nomor Kursi & Status */}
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
                              {isEmergency
                                ? "Jalur Darurat IGD"
                                : getPolyName(item)}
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

                      {/* Bagian Tengah: Pasien, Dokter, Keluhan, Catatan */}
                      <div className="space-y-2 text-xs">
                        <div className="flex items-center gap-2 text-slate-800 font-semibold">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          <span>{item.patient?.name || "Pasien"}</span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-600">
                          <Stethoscope className="w-3.5 h-3.5 text-slate-400" />
                          <span>{item.doctor?.name || "Dokter Jaga"}</span>
                        </div>
                        <div className="bg-white/80 rounded-xl border border-slate-200/70 p-2.5 text-slate-600 line-clamp-2">
                          {item.complaint || "Konsultasi rawat jalan"}
                        </div>

                        {note && (
                          <div
                            className={`rounded-xl p-2.5 border text-[11px] font-medium line-clamp-2 ${
                              isCancelled
                                ? "bg-rose-50 border-rose-200 text-rose-700"
                                : "bg-teal-50 border-teal-200 text-teal-800"
                            }`}
                          >
                            {note.replace("[DIBATALKAN]", "").trim()}
                          </div>
                        )}
                      </div>

                      {/* Bagian Bawah: Tombol Aksi */}
                      {isActive ? (
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            onClick={() => {
                              setSelectedAppt(item);
                              setDiagnosisText(
                                item.diagnosisNotes || item.diagnosis || ""
                              );
                            }}
                            className={`flex-1 py-2.5 rounded-xl text-xs font-bold text-white transition ${
                              isEmergency
                                ? "bg-rose-600 hover:bg-rose-700"
                                : "bg-teal-600 hover:bg-teal-700"
                            }`}
                          >
                            Periksa & Selesai
                          </button>
                          <button
                            onClick={() => {
                              setCancelAppt(item);
                              setCancelReason("");
                            }}
                            className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200 transition"
                            title="Batalkan Antrean"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 pt-1">
                          {isDone && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedAppt(item);
                                setDiagnosisText(
                                  item.diagnosisNotes || item.diagnosis || ""
                                );
                              }}
                              className="flex-1 py-2 rounded-xl bg-white border border-teal-200 text-teal-700 hover:bg-teal-50 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              Edit Catatan
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteAppointment(item.id, item.bookingCode)
                            }
                            className={`${
                              isDone ? "px-3" : "flex-1"
                            } py-2 rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50/50 text-xs font-bold flex items-center justify-center gap-1.5 transition`}
                            title="Hapus Riwayat"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            {!isDone && "Hapus Riwayat"}
                          </button>
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* TAB 2: MASTER DATA KLINIK */}
        {activeTab === "MASTER" && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-6"
          >
            {/* Master Poliklinik */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-5">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-teal-600" />
                Data Poliklinik
              </h2>

              <form onSubmit={handleAddPolyclinic} className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Kode (cth: GIGI)"
                    value={newPoly.code}
                    onChange={(e) =>
                      setNewPoly({ ...newPoly, code: e.target.value })
                    }
                    className="col-span-1 px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Nama Poliklinik"
                    value={newPoly.name}
                    onChange={(e) =>
                      setNewPoly({ ...newPoly, name: e.target.value })
                    }
                    className="col-span-2 px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <Plus className="w-4 h-4" /> Tambah Poliklinik
                </button>
              </form>

              <ul className="divide-y divide-slate-100 text-sm">
                {polyclinics.map((poly) => (
                  <li key={poly.id} className="py-2.5 flex justify-between">
                    <span className="font-semibold text-slate-800">
                      {poly.name}
                    </span>
                    <span className="font-mono text-xs bg-slate-100 px-2 py-0.5 rounded text-slate-600">
                      {poly.code}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Master Dokter */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-5">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Stethoscope className="w-4 h-4 text-teal-600" />
                Data Dokter Praktik
              </h2>

              <form onSubmit={handleAddDoctor} className="space-y-3">
                <input
                  type="text"
                  required
                  placeholder="Nama Dokter (cth: dr. Budi Santoso)"
                  value={newDoctor.name}
                  onChange={(e) =>
                    setNewDoctor({ ...newDoctor, name: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Spesialisasi"
                    value={newDoctor.specialty}
                    onChange={(e) =>
                      setNewDoctor({ ...newDoctor, specialty: e.target.value })
                    }
                    className="px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                  <select
                    required
                    value={newDoctor.polyclinicId}
                    onChange={(e) =>
                      setNewDoctor({
                        ...newDoctor,
                        polyclinicId: e.target.value,
                      })
                    }
                    className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  >
                    <option value="">Pilih Poli</option>
                    {polyclinics.map((poly) => (
                      <option key={poly.id} value={poly.id}>
                        {poly.name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <Plus className="w-4 h-4" /> Tambah Dokter
                </button>
              </form>

              <ul className="divide-y divide-slate-100 text-sm">
                {doctors.map((doc) => (
                  <li
                    key={doc.id}
                    className="py-2.5 flex justify-between items-center"
                  >
                    <div>
                      <div className="font-semibold text-slate-800">
                        {doc.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {doc.specialization ||
                          doc.specialty ||
                          "Dokter Praktik"}
                      </div>
                    </div>
                    <span className="text-xs font-medium text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded-full">
                      {doc.polyclinic?.name || "-"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        )}
      </main>

      {/* Modal Input Catatan Pemeriksaan Dokter */}
      {selectedAppt && (
        <div
          onClick={() => setSelectedAppt(null)}
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Catatan Pemeriksaan Dokter
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pasien:{" "}
                  <strong className="text-slate-800">
                    {selectedAppt.patient?.name || "Pasien"}
                  </strong>{" "}
                  ({selectedAppt.bookingCode})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAppt(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Template Cepat */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-slate-500">
                Template Cepat:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {DIAGNOSIS_TEMPLATES.map((tpl, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setDiagnosisText(tpl)}
                    className="px-2.5 py-1 rounded-full bg-teal-50 hover:bg-teal-100 text-teal-700 text-[11px] font-semibold transition text-left"
                  >
                    + {i === 0 ? "Doa Lekas Sembuh" : i === 1 ? "Jadwal Kontrol" : "Info Obat"}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={4}
              placeholder="Tuliskan hasil pemeriksaan, doa lekas sembuh, atau jadwal kontrol ulang..."
              value={diagnosisText}
              onChange={(e) => setDiagnosisText(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedAppt(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold hover:bg-slate-50"
              >
                Tutup
              </button>
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() =>
                  handleUpdateAppointment(
                    selectedAppt.id,
                    "SELESAI_DIPERIKSA",
                    diagnosisText
                  )
                }
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold disabled:opacity-60"
              >
                {updatingStatus ? "Menyimpan..." : "Simpan & Selesaikan"}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Modal Konfirmasi Pembatalan + Alasan */}
      {cancelAppt && (
        <div
          onClick={() => setCancelAppt(null)}
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    Batalkan Antrean?
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pasien:{" "}
                    <strong className="text-slate-800">
                      {cancelAppt.patient?.name || "Pasien"}
                    </strong>{" "}
                    ({cancelAppt.bookingCode})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCancelAppt(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700">
                Alasan Pembatalan
              </label>
              <div className="flex flex-wrap gap-1.5">
                {CANCEL_TEMPLATES.map((tpl, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setCancelReason(tpl)}
                    className="px-2.5 py-1 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold transition"
                  >
                    + {tpl}
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                placeholder="Tuliskan alasan pembatalan agar pasien mengerti..."
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelAppt(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() =>
                  handleUpdateAppointment(
                    cancelAppt.id,
                    "BATAL",
                    cancelReason
                  )
                }
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold disabled:opacity-60"
              >
                {updatingStatus ? "Membatalkan..." : "Konfirmasi Batal"}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
