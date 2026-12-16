"use client";

import { Clock, UserCheck } from "lucide-react";
import { DoctorData } from "@/types/clinic";
import { soundFX } from "@/lib/multimedia/sound";

interface DoctorSelectorProps {
  polyName?: string;
  doctors: DoctorData[];
  selectedDoctorId: number | undefined;
  selectedSeat: number | null;
  complaint: string;
  submitting: boolean;
  onSelectDoctor: (id: number) => void;
  onChangeComplaint: (text: string) => void;
  onConfirmManual: () => void;
}

export default function DoctorSelector({
  polyName,
  doctors,
  selectedDoctorId,
  selectedSeat,
  complaint,
  submitting,
  onSelectDoctor,
  onChangeComplaint,
  onConfirmManual,
}: DoctorSelectorProps) {
  const currentDoctor = doctors.find((d) => d.id === selectedDoctorId);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-sm">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-3">
          2. Pilih Dokter Praktik ({polyName})
        </span>

        <div className="space-y-3">
          {doctors.map((doc) => {
            const isSelected = doc.id === selectedDoctorId;
            return (
              <div
                key={doc.id}
                onClick={() => {
                  soundFX.playSeatSelect();
                  onSelectDoctor(doc.id);
                }}
                className={`p-4 rounded-2xl border-2 cursor-pointer transition ${
                  isSelected ? "border-teal-600 bg-teal-50/30" : "border-slate-100 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <img
                    src={doc.photoUrl || "https://api.dicebear.com/9.x/avataaars/svg?seed=Doc"}
                    alt={doc.name}
                    className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 object-cover"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-sm text-slate-900 truncate">{doc.name}</h4>
                    <p className="text-xs text-teal-600 font-medium">{doc.specialization}</p>
                    {doc.schedule ? (
                      <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] text-slate-600">
                        <span className="inline-flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded-md font-semibold">
                          <Clock className="w-3 h-3 text-teal-600" />
                          {doc.schedule.startTime} - {doc.schedule.endTime}
                        </span>
                        <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md font-bold">
                          <UserCheck className="w-3 h-3" />
                          Sisa {doc.remainingQuota} Kursi
                        </span>
                      </div>
                    ) : (
                      <span className="text-[11px] text-rose-500 font-semibold mt-1 inline-block">
                        Tidak ada jadwal pada tanggal ini
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {currentDoctor?.schedule && (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
            3. Keluhan & Konfirmasi Antrean
          </span>

          <div>
            <label className="text-xs font-semibold text-slate-600 mb-1 block">
              Keluhan Singkat (Opsional)
            </label>
            <textarea
              rows={2}
              placeholder="Misal: Demam sejak kemarin malam, pusing..."
              value={complaint}
              onChange={(e) => onChangeComplaint(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <button
            type="button"
            disabled={submitting || !selectedSeat}
            onClick={onConfirmManual}
            className="w-full py-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-md shadow-teal-200 transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {selectedSeat
              ? `Konfirmasi Kursi #${selectedSeat} Sekarang`
              : "Klik Nomor Kursi di Samping (atau Pakai Mode Cepat)"}
          </button>
        </div>
      )}
    </div>
  );
}
