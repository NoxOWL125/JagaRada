"use client";

import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, XCircle } from "lucide-react";
import { AppointmentData } from "@/types/clinic";

interface AppointmentTicketCardProps {
  appointment: AppointmentData;
  onCancel: (id: number) => void;
}

export default function AppointmentTicketCard({
  appointment: apt,
  onCancel,
}: AppointmentTicketCardProps) {
  const isIgd = apt.bookingMode === "EMERGENCY";

  return (
    <div
      className={`bg-white rounded-3xl border-2 overflow-hidden shadow-sm flex flex-col justify-between ${
        isIgd ? "border-rose-400" : "border-slate-200/80"
      }`}
    >
      <div>
        <div
          className={`px-5 py-3.5 text-white flex items-center justify-between ${
            isIgd ? "bg-rose-600" : "bg-teal-600"
          }`}
        >
          <div>
            <span className="text-[10px] uppercase tracking-widest opacity-80 block">
              Kode Antrean JagaRaga
            </span>
            <span className="font-extrabold text-base tracking-wider">{apt.bookingCode}</span>
          </div>

          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/20 backdrop-blur-sm">
            {apt.status.replace("_", " ")}
          </span>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-teal-600">{apt.doctor.polyclinic.name}</span>
            <h3 className="font-extrabold text-base text-slate-900">{apt.doctor.name}</h3>
            <p className="text-xs text-slate-500">
              Tanggal: <strong className="text-slate-700">{apt.appointmentDate}</strong>
            </p>
            <div className="flex items-center gap-3 pt-1">
              <div className="px-3 py-1.5 rounded-xl bg-slate-100">
                <span className="text-[10px] text-slate-500 block">Nomor Kursi</span>
                <span className="text-lg font-black text-slate-900">
                  #{String(apt.queueNumber).padStart(2, "0")}
                </span>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-amber-50">
                <span className="text-[10px] text-amber-700 block">Estimasi Panggil</span>
                <span className="text-sm font-extrabold text-amber-800">{apt.estimatedTime}</span>
              </div>
            </div>
          </div>

          <div className="p-2.5 bg-white rounded-2xl border border-slate-200 shrink-0">
            <QRCodeSVG value={apt.bookingCode} size={84} />
          </div>
        </div>

        {apt.diagnosisNotes && (
          <div className="mx-5 mb-4 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
            <p className="font-bold flex items-center gap-1.5 mb-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Ringkasan Diagnosis Dokter:
            </p>
            <p>{apt.diagnosisNotes}</p>
          </div>
        )}
      </div>

      {apt.status === "TERDAFTAR" && (
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={() => onCancel(apt.id)}
            className="text-xs font-bold text-rose-600 hover:text-rose-700 flex items-center gap-1"
          >
            <XCircle className="w-4 h-4" />
            Batalkan Janji Temu
          </button>
        </div>
      )}
    </div>
  );
}
