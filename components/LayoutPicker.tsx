"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { Monitor, Smartphone, TabletSmartphone } from "lucide-react";
import Bg3D from "./Bg3D";
import MatrixRain from "./MatrixRain";
import Logo from "./Logo";

const LAYOUTS = [
  {
    id: "pc" as const,
    label: "PC",
    desc: "Layout completo de desktop — sidebars, lista de membros e painéis laterais.",
    icon: Monitor,
    accent: "#22d3ee",
  },
  {
    id: "ios" as const,
    label: "iOS",
    desc: "Layout mobile estilo iPhone — telas por nível, visual limpo e arredondado.",
    icon: TabletSmartphone,
    accent: "#a78bfa",
  },
  {
    id: "android" as const,
    label: "Android",
    desc: "Layout mobile estilo Android — navegação por telas com visual vibrante.",
    icon: Smartphone,
    accent: "#4ade80",
  },
  {
    id: "tablet" as const,
    label: "Tablet",
    desc: "Layout tablet — baseado no PC, com moldura e proporção de tablet.",
    icon: TabletSmartphone,
    accent: "#f472b6",
  },
];

export default function LayoutPicker({ onDone }: { onDone?: () => void }) {
  const updateSettings = useStore((s) => s.updateSettings);
  const [picked, setPicked] = useState<string | null>(null);

  const choose = (id: "pc" | "ios" | "android" | "tablet") => {
    setPicked(id);
    updateSettings({ layout: id });
    setTimeout(() => onDone?.(), 350);
  };

  return (
    <main className="neon-bg relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <Bg3D />
      <MatrixRain opacity={0.07} />
      <div className="scanlines pointer-events-none absolute inset-0 opacity-60" />

      <div className="glass animate-panel-in relative w-full max-w-2xl rounded-2xl p-6 sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <Logo size={44} />
          <h1 className="mt-3 font-display text-xl font-black tracking-[0.25em] text-ink uppercase">
            Escolha seu layout
          </h1>
          <p className="mt-1 font-body text-sm text-ink-dim">
            Você pode trocar depois nas configurações. Layouts mobile funcionam em qualquer tela.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {LAYOUTS.map((l) => {
            const Icon = l.icon;
            const active = picked === l.id;
            return (
              <button
                key={l.id}
                onClick={() => choose(l.id)}
                className={`group flex flex-col items-center gap-2 rounded-2xl border p-5 text-center transition-all duration-200 ${
                  active
                    ? "scale-[1.03] border-transparent"
                    : "border-edge bg-abyss/40 hover:border-ink-dim/40"
                }`}
                style={active ? { borderColor: l.accent, boxShadow: `0 0 24px ${l.accent}44` } : {}}
              >
                <span
                  className="flex h-14 w-14 items-center justify-center rounded-2xl transition-transform group-hover:scale-110"
                  style={{ background: `${l.accent}18`, color: l.accent }}
                >
                  <Icon size={26} strokeWidth={1.8} />
                </span>
                <span className="font-display text-sm font-black tracking-widest uppercase" style={{ color: active ? l.accent : "#e8e8e8" }}>
                  {l.label}
                </span>
                <span className="font-body text-[11px] leading-snug text-ink-dim">{l.desc}</span>
              </button>
            );
          })}
        </div>
      </div>
    </main>
  );
}
