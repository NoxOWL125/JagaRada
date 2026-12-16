"use client";

import { Calendar, Stethoscope, Smile, HeartPulse } from "lucide-react";
import { PolyclinicData } from "@/types/clinic";
import { soundFX } from "@/lib/multimedia/sound";

interface PolyclinicSelectorProps {
  polyclinics: PolyclinicData[];
  selectedPolyId: number | undefined;
  selectedDate: string;
  onSelectPoly: (id: number) => void;
  onChangeDate: (date: string) => void;
}

export default function PolyclinicSelector({
  polyclinics,
  selectedPolyId,
  selectedDate,
  onSelectPoly,
  onChangeDate,
}: PolyclinicSelectorProps) {
  const renderIcon = (iconName: string) => {
    if (iconName === "Smile") return <Smile className="w-5 h-5" />;
    if (iconName === "HeartPulse") return <HeartPulse className="w-5 h-5" />;
    return <Stethoscope className="w-5 h-5" />;
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-sm">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
          1. Pilih Tanggal & Layanan Poli
        </span>
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-teal-600" />
          <input
            type="date"
            value={selectedDate}
            min={new Date().toISOString().split("T")[0]}
            onChange={(e) => onChangeDate(e.target.value)}
            className="text-xs font-bold text-slate-800 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {polyclinics.map((poly) => {
          const active = poly.id === selectedPolyId;
          return (
            <button
              key={poly.id}
              type="button"
              onClick={() => {
                soundFX.playSeatSelect();
                onSelectPoly(poly.id);
              }}
              className={`text-left p-4 rounded-2xl border-2 transition flex items-start gap-3.5 ${
                active
                  ? "border-teal-600 bg-teal-50/50 shadow-sm"
                  : "border-slate-100 bg-slate-50/50 hover:border-slate-300"
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  active ? "bg-teal-600 text-white" : "bg-white text-teal-600 border border-slate-200"
                }`}
              >
                {renderIcon(poly.iconName)}
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900">{poly.name}</h3>
                <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{poly.description}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
