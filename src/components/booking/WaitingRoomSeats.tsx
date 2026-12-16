"use client";

import { motion } from "framer-motion";
import { Clock, Zap, Armchair, CheckCircle2, Info, DoorOpen } from "lucide-react";
import { SeatItem } from "@/types/clinic";
import { soundFX } from "@/lib/multimedia/sound";

interface WaitingRoomSeatsProps {
  seats: SeatItem[];
  selectedSeat: number | null;
  onSelectSeat: (seatNumber: number) => void;
  onQuickBook: () => void;
  submitting: boolean;
  doctorName: string;
}

export default function WaitingRoomSeats({
  seats,
  selectedSeat,
  onSelectSeat,
  onQuickBook,
  submitting,
  doctorName,
}: WaitingRoomSeatsProps) {
  const firstAvailable = seats.find((s) => !s.isBooked);
  const activeSeatObj = seats.find((s) => s.seatNumber === selectedSeat);

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 md:p-6 flex flex-col justify-between">
      <div>
        {/* Header Ruang Tunggu & Tombol Mode Cepat */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-teal-600 bg-teal-50 px-2.5 py-1 rounded-full">
              Denah Ruang Tunggu
            </span>
            <h3 className="text-lg font-bold text-slate-900 mt-1.5">
              Pilih Nomor Kursi atau Mode Cepat
            </h3>
          </div>

          {firstAvailable && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                soundFX.playSeatSelect();
                onQuickBook();
              }}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center gap-2 shadow-sm shadow-amber-200 transition disabled:opacity-50"
            >
              <Zap className="w-4 h-4 fill-white" />
              Mode Cepat (#{firstAvailable.seatNumber} • {firstAvailable.estimatedTime})
            </button>
          )}
        </div>

        {/* Area Denah 2.5D Perspektif Ringan (Mode Hemat) */}
        <div
          className="mt-5 rounded-2xl bg-gradient-to-b from-slate-100/90 via-teal-50/40 to-slate-100/70 border border-slate-200/70 p-5"
          style={{ perspective: "900px" }}
        >
          {/* Pintu Ruang Periksa Dokter */}
          <div className="mb-6 flex flex-col items-center">
            <div className="inline-flex items-center gap-2 py-2 px-5 rounded-2xl bg-gradient-to-r from-teal-600 to-cyan-600 text-white text-center shadow-sm">
              <DoorOpen className="w-4 h-4 text-teal-100 shrink-0" />
              <div className="text-left">
                <p className="text-[9px] uppercase tracking-widest opacity-85">Ruang Konsultasi</p>
                <p className="text-xs font-bold truncate max-w-[200px]">{doctorName}</p>
              </div>
            </div>
            <span className="text-[10px] text-slate-400 mt-1">Area Depan (Arah Panggilan)</span>
          </div>

          {/* Grid Kursi Interaktif dengan Kemiringan Perspektif Halus */}
          {seats.length === 0 ? (
            <div className="text-center py-8 text-sm text-slate-400">
              Dokter tidak memiliki jadwal praktik pada tanggal ini.
            </div>
          ) : (
            <div
              className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 max-w-lg mx-auto"
              style={{ transform: "rotateX(8deg)", transformStyle: "preserve-3d" }}
            >
              {seats.map((seat, idx) => {
                const isSelected = selectedSeat === seat.seatNumber;

                return (
                  <motion.button
                    key={seat.seatNumber}
                    type="button"
                    disabled={seat.isBooked || submitting}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.16, delay: idx * 0.015 }}
                    whileHover={!seat.isBooked ? { y: -2 } : {}}
                    whileTap={!seat.isBooked ? { scale: 0.97 } : {}}
                    onClick={() => {
                      soundFX.playSeatSelect();
                      onSelectSeat(seat.seatNumber);
                    }}
                    className={`relative group rounded-xl p-2.5 border-2 flex flex-col items-center justify-center transition-colors ${
                      seat.isBooked
                        ? "bg-slate-200/70 border-slate-300 text-slate-400 cursor-not-allowed opacity-75"
                        : isSelected
                        ? "bg-teal-600 border-teal-700 text-white shadow-md shadow-teal-200"
                        : "bg-white border-emerald-200 hover:border-teal-500 text-slate-800 cursor-pointer shadow-xs"
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      <Armchair className="w-4 h-4" />
                      <span className="text-xs font-extrabold">
                        {String(seat.seatNumber).padStart(2, "0")}
                      </span>
                    </div>

                    <span
                      className={`mt-1 text-[10px] font-semibold flex items-center gap-0.5 ${
                        seat.isBooked
                          ? "text-slate-400"
                          : isSelected
                          ? "text-teal-100"
                          : "text-teal-700"
                      }`}
                    >
                      <Clock className="w-2.5 h-2.5" />
                      {seat.isBooked ? "Terisi" : seat.estimatedTime}
                    </span>

                    {isSelected && (
                      <span className="absolute -top-1.5 -right-1.5 bg-amber-400 text-slate-900 rounded-full p-0.5 shadow">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Legenda & Info Grace Period */}
      <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-white border border-emerald-400 inline-block" />
              Kosong
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-teal-600 inline-block" />
              Pilihanmu
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-slate-300 inline-block" />
              Terisi
            </span>
          </div>

          {activeSeatObj && (
            <span className="font-semibold text-teal-700">
              Terpilih: Kursi #{activeSeatObj.seatNumber} (Estimasi {activeSeatObj.estimatedTime} WIB)
            </span>
          )}
        </div>

        <div className="flex items-start gap-2 p-3 rounded-xl bg-sky-50 text-sky-800 text-xs">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-sky-600" />
          <p>
            <strong>Tips Perjalanan:</strong> Harap hadir <strong>10 menit sebelum estimasi jam panggil</strong> agar nomor antrean tidak terlewat.
          </p>
        </div>
      </div>
    </div>
  );
}
