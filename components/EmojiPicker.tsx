"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { EMOJIS, QUICK_EMOJIS } from "@/lib/emojis";

export default function EmojiPicker({
  onPick,
  onClose,
}: {
  onPick: (emoji: string) => void;
  onClose: () => void;
}) {
  const customEmojis = useStore((s) => s.customEmojis);
  const ref = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<"std" | "custom">("std");

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="absolute bottom-14 left-0 z-30 flex max-h-72 w-72 flex-col overflow-hidden rounded-xl border border-neon-cyan/20 bg-panel/95 shadow-2xl backdrop-blur"
    >
      <div className="flex border-b border-edge">
        {(["std", "custom"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 font-display text-[10px] font-bold tracking-widest uppercase transition-colors ${
              tab === t ? "bg-neon-cyan/10 text-neon-cyan" : "text-ink-dim hover:text-ink"
            }`}
          >
            {t === "std" ? "Emojis" : "Custom"}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {tab === "std" ? (
          <>
            <div className="mb-2 grid grid-cols-6 gap-1">
              {QUICK_EMOJIS.map((e) => (
                <button
                  key={e}
                  onClick={() => onPick(e)}
                  className="rounded-lg p-1.5 text-xl transition-transform hover:scale-125 hover:bg-panel-2"
                >
                  {e}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-8 gap-0.5">
              {EMOJIS.map((e, i) => (
                <button
                  key={i}
                  onClick={() => onPick(e)}
                  className="rounded p-1 text-lg transition-transform hover:scale-125 hover:bg-panel-2"
                >
                  {e}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="grid grid-cols-4 gap-2 p-1">
            {customEmojis.length === 0 && (
              <p className="col-span-4 py-6 text-center font-body text-xs text-ink-dim">
                nenhum emoji custom — adicione em Configurações → Emojis
              </p>
            )}
            {customEmojis.map((ce) => (
              <button
                key={ce.id}
                onClick={() => onPick(`<:${ce.name}:${ce.id}>`)}
                title={`<:${ce.name}:${ce.id}>`}
                className="flex flex-col items-center gap-1 rounded-lg p-2 transition-colors hover:bg-panel-2"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={ce.url} alt={ce.name} className="h-8 w-8 object-contain" />
                <span className="font-body text-[9px] text-ink-dim">:{ce.name}:</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function EmojiText({ text }: { text: string }) {
  // renderiza :nome: e <:nome:id> de emojis custom inline
  const customEmojis = useStore((s) => s.customEmojis);
  const parts = text.split(/(<:[\w-]+:[\w-]+>|:[\w-]+:)/g);
  return (
    <>
      {parts.map((p, i) => {
        let ce = null;
        if (p.startsWith("<:") && p.endsWith(">")) {
          const inner = p.slice(2, -1);
          const [name, id] = inner.split(":");
          ce = customEmojis.find((e) => e.name === name || e.id === id) ?? null;
        } else if (p.startsWith(":") && p.endsWith(":")) {
          const name = p.slice(1, -1);
          ce = customEmojis.find((e) => e.name === name) ?? null;
        }
        if (ce) {
          // eslint-disable-next-line @next/next/no-img-element
          return <img key={i} src={ce.url} alt={p} title={p} className="inline-block h-5 w-5 align-text-bottom" />;
        }
        return <span key={i}>{p}</span>;
      })}
    </>
  );
}
