"use client";

/** Efeitos sonoros via WebAudio — sem assets, tudo sintetizado */

let ctx: AudioContext | null = null;

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = "sine", vol = 0.08) {
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime + start);
  g.gain.setValueAtTime(0, c.currentTime + start);
  g.gain.linearRampToValueAtTime(vol, c.currentTime + start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
  o.connect(g).connect(c.destination);
  o.start(c.currentTime + start);
  o.stop(c.currentTime + start + dur + 0.05);
}

export const sfx = {
  /** entrou no canal de voz — "bloip" ascendente */
  voiceJoin() {
    tone(440, 0, 0.09, "triangle", 0.07);
    tone(660, 0.07, 0.12, "triangle", 0.07);
  },
  /** saiu do canal de voz — descendente */
  voiceLeave() {
    tone(660, 0, 0.09, "triangle", 0.06);
    tone(440, 0.07, 0.14, "triangle", 0.06);
  },
  /** começou a transmitir tela */
  shareStart() {
    tone(523, 0, 0.08, "square", 0.04);
    tone(784, 0.08, 0.1, "square", 0.04);
    tone(1046, 0.16, 0.14, "square", 0.045);
  },
  /** parou a transmissão */
  shareStop() {
    tone(1046, 0, 0.08, "square", 0.04);
    tone(784, 0.08, 0.1, "square", 0.04);
    tone(523, 0.16, 0.14, "square", 0.045);
  },
  /** câmera ligou/desligou */
  cameraOn() {
    tone(660, 0, 0.07, "triangle", 0.06);
    tone(990, 0.06, 0.1, "triangle", 0.06);
  },
  cameraOff() {
    tone(990, 0, 0.07, "triangle", 0.06);
    tone(660, 0.06, 0.12, "triangle", 0.06);
  },
  /** mute/unmute */
  mute(on: boolean) {
    tone(on ? 330 : 520, 0, 0.07, "sine", 0.06);
  },
  /** notificação de mensagem */
  message() {
    tone(880, 0, 0.06, "sine", 0.045);
    tone(1174, 0.06, 0.09, "sine", 0.045);
  },
  /** clique de UI */
  click() {
    tone(1200, 0, 0.03, "square", 0.025);
  },
  /** som personalizado de entrada/saída na chamada (packs) */
  voicePack(pack: string | undefined, join: boolean) {
    const p = pack ?? "default";
    if (p === "none") return;
    if (p === "neon") {
      if (join) { tone(880, 0, 0.07, "sawtooth", 0.04); tone(1320, 0.07, 0.1, "sawtooth", 0.04); }
      else { tone(1320, 0, 0.07, "sawtooth", 0.04); tone(880, 0.07, 0.1, "sawtooth", 0.04); }
      return;
    }
    if (p === "bell") {
      if (join) { tone(1046, 0, 0.2, "sine", 0.05); tone(1568, 0.05, 0.25, "sine", 0.03); }
      else { tone(1568, 0, 0.2, "sine", 0.05); tone(1046, 0.05, 0.25, "sine", 0.03); }
      return;
    }
    if (p === "retro") {
      if (join) { tone(440, 0, 0.06, "square", 0.04); tone(660, 0.06, 0.06, "square", 0.04); tone(880, 0.12, 0.1, "square", 0.04); }
      else { tone(880, 0, 0.06, "square", 0.04); tone(660, 0.06, 0.06, "square", 0.04); tone(440, 0.12, 0.1, "square", 0.04); }
      return;
    }
    if (join) sfx.voiceJoin(); else sfx.voiceLeave();
  },
};
