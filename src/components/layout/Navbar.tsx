"use client";

import { useRouter } from "next/navigation";
import { HeartPulse, Siren, Volume2, VolumeX, LayoutDashboard, Settings, LogOut } from "lucide-react";
import { soundFX } from "@/lib/multimedia/sound";

interface NavbarProps {
  userRole: string;
  muted: boolean;
  onToggleMute: () => void;
  onOpenIgd: () => void;
  onLogout: () => void;
}

export default function Navbar({
  userRole,
  muted,
  onToggleMute,
  onOpenIgd,
  onLogout,
}: NavbarProps) {
  const router = useRouter();

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-sm">
            <HeartPulse className="w-5 h-5" />
          </div>
          <div>
            <span className="font-extrabold text-lg tracking-tight text-slate-900">JagaRaga</span>
            <span className="hidden md:inline-block text-xs text-slate-400 ml-2">
              — Jaga Ragamu, maka Sehat menantimu
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => {
              soundFX.playEmergencyAlert();
              onOpenIgd();
            }}
            className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm shadow-rose-200 animate-pulse hover:animate-none transition"
          >
            <Siren className="w-4 h-4" />
            <span>Darurat / IGD</span>
          </button>

          {userRole === "ADMIN" && (
            <button
              type="button"
              onClick={() => router.push("/admin")}
              className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-800 transition"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span className="hidden sm:inline">Panel Admin</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            title={muted ? "Nyalakan Efek Suara" : "Bisukan Efek Suara"}
            className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 transition"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => router.push("/settings")}
            title="Pengaturan Akun"
            className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-teal-600 hover:border-teal-200 transition"
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onLogout}
            title="Keluar"
            className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-rose-600 hover:border-rose-200 transition"
          >
            <LogOut className="w-4 h-4" />
          </button>

        </div>
      </div>
    </header>
  );
}
