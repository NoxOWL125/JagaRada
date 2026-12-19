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
} from "lucide-react";
import { toast } from "sonner";
import Navbar from "@/components/layout/Navbar";
import { soundFX } from "@/lib/multimedia/sound";

interface AppointmentItem {
  id: number;
  bookingCode: string;
  queueNumber: number | null;
  status: string;
  bookingMode: string;
  complaint: string | null;
  diagnosis: string | null;
  appointmentDate: string;
  patient?: { name: string; email: string; phone?: string | null };
  doctor?: { name: string; specialty: string };
  polyclinic?: { name: string; code: string };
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
  specialty: string;
  polyclinicId: number;
  polyclinic?: { name: string };
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ name: string; role: string } | null>(null);
  const [activeTab, setActiveTab] = useState<"QUEUE" | "MASTER">("QUEUE");
  const [loading, setLoading] = useState(true);
  const [muted, setMuted] = useState(false);

  // Data Antrean
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAppt, setSelectedAppt] = useState<AppointmentItem | null>(null);
  const [diagnosisText, setDiagnosisText] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Data Master
  const [polyclinics, setPolyclinics] = useState<PolyclinicItem[]>([]);
  const [doctors, setDoctors] = useState<DoctorItem[]>([]);
  const [newPoly, setNewPoly] = useState({ name: "", code: "", description: "" });
  const [newDoctor, setNewDoctor] = useState({
    name: "",
    specialty: "",
    polyclinicId: "",
  });

  const loadData = useCallback(async () => {
    try {
      const [apptRes, masterRes] = await Promise.all([
        fetch("/api/appointments"),
        fetch("/api/admin/master"),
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

  const handleUpdateAppointment = async (
    id: number,
    status: string,
    diagnosis?: string
  ) => {
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/appointments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, diagnosis }),
      });

      if (!res.ok) {
        const err = await res.json();
        toast.error(err.error || "Gagal memperbarui status antrean.");
        return;
      }

      soundFX.playSuccessChime();
      toast.success(`Status antrean diubah menjadi ${status}`);
      setSelectedAppt(null);
      setDiagnosisText("");
      await loadData();
    } catch {
      toast.error("Terjadi kesalahan jaringan.");
    } finally {
      setUpdatingStatus(false);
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
      const q = searchQuery.toLowerCase();
      return (
        item.bookingCode?.toLowerCase().includes(q) ||
        item.patient?.name?.toLowerCase().includes(q) ||
        item.polyclinic?.name?.toLowerCase().includes(q) ||
        item.doctor?.name?.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (a.bookingMode === "EMERGENCY" && b.bookingMode !== "EMERGENCY") return -1;
      if (a.bookingMode !== "EMERGENCY" && b.bookingMode === "EMERGENCY") return 1;
      return b.id - a.id;
    });

  const stats = {
    total: appointments.length,
    waiting: appointments.filter((a) => a.status === "MENUNGGU").length,
    emergency: appointments.filter(
      (a) => a.bookingMode === "EMERGENCY" && a.status === "MENUNGGU"
    ).length,
    done: appointments.filter((a) => a.status === "SELESAI").length,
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
              Kelola antrean pasien, prioritas IGD, diagnosis dokter, dan master data
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={loadData}
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Muat Ulang
            </button>
          </div>
        </div>

        {/* Kartu Ringkasan Statistik */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Total Antrean</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.total}</p>
          </div>
          <div className="bg-white rounded-2xl border border-amber-200/80 p-4 shadow-sm">
            <p className="text-xs font-medium text-amber-700 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Menunggu
            </p>
            <p className="text-2xl font-extrabold text-amber-600 mt-1">{stats.waiting}</p>
          </div>
          <div className="bg-white rounded-2xl border border-rose-200/80 p-4 shadow-sm">
            <p className="text-xs font-medium text-rose-700 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" /> Darurat IGD Aktif
            </p>
            <p className="text-2xl font-extrabold text-rose-600 mt-1">{stats.emergency}</p>
          </div>
          <div className="bg-white rounded-2xl border border-teal-200/80 p-4 shadow-sm">
            <p className="text-xs font-medium text-teal-700 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Selesai Diperiksa
            </p>
            <p className="text-2xl font-extrabold text-teal-600 mt-1">{stats.done}</p>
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
            Antrean & Pemeriksaan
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

        {/* TAB 1: ANTREAN & PEMERIKSAAN */}
        {activeTab === "QUEUE" && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="Cari kode booking, pasien, poli, atau dokter..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase">
                      <th className="py-3.5 px-4">Kode / Kursi</th>
                      <th className="py-3.5 px-4">Pasien</th>
                      <th className="py-3.5 px-4">Poli & Dokter</th>
                      <th className="py-3.5 px-4">Keluhan</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredAppointments.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="py-10 text-center text-slate-400 text-sm"
                        >
                          Belum ada data antrean yang sesuai.
                        </td>
                      </tr>
                    ) : (
                      filteredAppointments.map((item) => (
                        <tr
                          key={item.id}
                          className={
                            item.bookingMode === "EMERGENCY" &&
                            item.status === "MENUNGGU"
                              ? "bg-rose-50/60"
                              : "hover:bg-slate-50/60"
                          }
                        >
                          <td className="py-3.5 px-4 font-mono text-xs font-bold text-slate-800">
                            <div>{item.bookingCode}</div>
                            {item.bookingMode === "EMERGENCY" ? (
                              <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">
                                <AlertTriangle className="w-3 h-3" /> IGD DARURAT
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-500 font-sans">
                                Kursi #{item.queueNumber ?? "-"}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-slate-900">
                              {item.patient?.name || "Pasien"}
                            </div>
                            <div className="text-xs text-slate-500">
                              {item.patient?.phone || item.patient?.email || "-"}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-slate-800">
                              {item.polyclinic?.name || "-"}
                            </div>
                            <div className="text-xs text-slate-500">
                              {item.doctor?.name || "Dokter Jaga"}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 max-w-[200px] truncate text-xs text-slate-600">
                            {item.complaint || "-"}
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold ${
                                item.status === "SELESAI"
                                  ? "bg-teal-100 text-teal-700"
                                  : item.status === "BATAL"
                                  ? "bg-slate-200 text-slate-600"
                                  : "bg-amber-100 text-amber-700"
                              }`}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                            {item.status === "MENUNGGU" && (
                              <>
                                <button
                                  onClick={() => {
                                    setSelectedAppt(item);
                                    setDiagnosisText(item.diagnosis || "");
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition"
                                >
                                  Periksa & Selesai
                                </button>
                                <button
                                  onClick={() =>
                                    handleUpdateAppointment(item.id, "BATAL")
                                  }
                                  className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200 transition"
                                  title="Batalkan Antrean"
                                >
                                  <XCircle className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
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
                    <span className="font-semibold text-slate-800">{poly.name}</span>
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
                      setNewDoctor({ ...newDoctor, polyclinicId: e.target.value })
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
                  <li key={doc.id} className="py-2.5 flex justify-between items-center">
                    <div>
                      <div className="font-semibold text-slate-800">{doc.name}</div>
                      <div className="text-xs text-slate-500">{doc.specialty}</div>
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

      {/* Modal Input Diagnosis Dokter */}
      {selectedAppt && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-extrabold text-slate-900">
              Catatan Pemeriksaan Dokter
            </h3>
            <p className="text-xs text-slate-500">
              Pasien: <strong className="text-slate-800">{selectedAppt.patient?.name}</strong>{" "}
              ({selectedAppt.bookingCode})
            </p>
            <textarea
              rows={4}
              placeholder="Tuliskan hasil pemeriksaan, diagnosis, atau resep singkat..."
              value={diagnosisText}
              onChange={(e) => setDiagnosisText(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setSelectedAppt(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold hover:bg-slate-50"
              >
                Tutup
              </button>
              <button
                disabled={updatingStatus}
                onClick={() =>
                  handleUpdateAppointment(
                    selectedAppt.id,
                    "SELESAI",
                    diagnosisText
                  )
                }
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold disabled:opacity-60"
              >
                {updatingStatus ? "Menyimpan..." : "Simpan & Selesaikan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
