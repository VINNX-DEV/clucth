"use client";

/**
 * Motor de voz WebRTC (mesh) — sinalização via WebSocket do clutch-api (/ws).
 * Cada sala = canal de voz; cada par de participantes tem um RTCPeerConnection.
 */

import type { UserSettings } from "./types";
import { getToken } from "./api";

export type ShareQuality = {
  key: string;
  label: string;
  w: number;
  h: number;
  fps: number;
};

export const SHARE_QUALITIES: ShareQuality[] = [
  { key: "4k60", label: "4K · 60fps", w: 3840, h: 2160, fps: 60 },
  { key: "4k30", label: "4K · 30fps", w: 3840, h: 2160, fps: 30 },
  { key: "1440p60", label: "2K · 60fps", w: 2560, h: 1440, fps: 60 },
  { key: "1080p60", label: "1080p · 60fps", w: 1920, h: 1080, fps: 60 },
  { key: "1080p30", label: "1080p · 30fps", w: 1920, h: 1080, fps: 30 },
  { key: "720p120", label: "720p · 120fps", w: 1280, h: 720, fps: 120 },
  { key: "720p60", label: "720p · 60fps", w: 1280, h: 720, fps: 60 },
  { key: "720p30", label: "720p · 30fps", w: 1280, h: 720, fps: 30 },
];

const ICE_SERVERS: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
];

export function wsUrl(): string {
  if (typeof window === "undefined") return "";
  const env = process.env.NEXT_PUBLIC_WS_URL;
  if (env) {
    // aceita ws(s)://host[:porta]/ws ou https://host (converte p/ wss + /ws)
    if (/^wss?:\/\//.test(env)) return env;
    const u = new URL(env);
    u.protocol = u.protocol === "https:" ? "wss:" : "ws:";
    if (!u.pathname.endsWith("/ws")) u.pathname = `${u.pathname.replace(/\/+$/, "")}/ws`;
    return u.toString();
  }
  const h = window.location.hostname;
  if (h === "localhost" || h === "127.0.0.1") return "ws://localhost:4000/ws";
  const proto = window.location.protocol === "https:" ? "wss" : "ws";
  return `${proto}://${h}/ws`;
}

export type RemoteMedia = {
  cam: MediaStream | null;
  screen: MediaStream | null;
};

type Callbacks = {
  onPeers: (ids: string[]) => void;
  onRemoteMedia: (userId: string, media: RemoteMedia | null) => void;
  onMediaState: (userId: string, kind: "cam" | "screen", on: boolean) => void;
  onLevels: (levels: Record<string, number>) => void;
  onPresence?: (rooms: Record<string, { userId: string; live: boolean }[]>) => void;
  onError?: (msg: string) => void;
};

type PCState = {
  pc: RTCPeerConnection;
  polite: boolean;
  makingOffer: boolean;
  ignoreOffer: boolean;
};

export class VoiceSession {
  private ws: WebSocket | null = null;
  private channelId = "";
  private me = "";
  private peers = new Set<string>();
  private pcs = new Map<string, PCState>();
  private localRaw: MediaStream | null = null;
  private localProcessed: MediaStream | null = null;
  private camStream: MediaStream | null = null;
  private camTrack: MediaStreamTrack | null = null;
  private camSenders = new Map<string, RTCRtpSender>();
  private shareStream: MediaStream | null = null;
  private shareTrack: MediaStreamTrack | null = null;
  private shareSenders = new Map<string, RTCRtpSender>();
  private remoteStreams = new Map<string, MediaStream>();
  private remoteCam = new Map<string, MediaStream>();
  private remoteScreen = new Map<string, MediaStream>();
  private mediaState = new Map<string, { cam: boolean; screen: boolean }>();
  private remoteAudio = new Map<string, HTMLAudioElement>();
  private audioCtx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private analysers = new Map<string, AnalyserNode>();
  private levelTimer: ReturnType<typeof setInterval> | null = null;
  private cb: Callbacks;
  private getSettings: () => UserSettings;
  private closed = false;

  constructor(cb: Callbacks, getSettings: () => UserSettings, me: string) {
    this.cb = cb;
    this.getSettings = getSettings;
    this.me = me;
  }

  get peerIds() {
    return [...this.peers];
  }
  get localStream() {
    return this.localProcessed ?? this.localRaw;
  }
  get isSharing() {
    return !!this.shareTrack;
  }
  get isCamOn() {
    return !!this.camTrack;
  }
  get localCamStream() {
    return this.camStream;
  }
  get screenStream() {
    return this.shareStream;
  }
  get shareQualityKey() {
    return (this.shareStream as any)?.qualityKey as string | undefined;
  }

  /* ---------------- conexão ---------------- */

  async join(channelId: string): Promise<void> {
    this.channelId = channelId;
    const s = this.getSettings();

    // microfone real com as configs de áudio do usuário
    this.localRaw = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: s.echoCancellation,
        noiseSuppression: s.noiseSuppression,
        autoGainControl: s.autoGainControl,
      },
      video: false,
    });

    // cadeia: mic -> ganho (sensibilidade) -> stream processado p/ WebRTC + analyser
    this.audioCtx = new AudioContext();
    const src = this.audioCtx.createMediaStreamSource(this.localRaw);
    this.gainNode = this.audioCtx.createGain();
    this.gainNode.gain.value = s.micSensitivity;
    const dest = this.audioCtx.createMediaStreamDestination();
    src.connect(this.gainNode);
    this.gainNode.connect(dest);
    const analyser = this.audioCtx.createAnalyser();
    analyser.fftSize = 512;
    this.gainNode.connect(analyser);
    this.analysers.set(this.me, analyser);
    this.localProcessed = dest.stream;

    // websocket de sinalização
    await new Promise<void>((resolve, reject) => {
      const ws = new WebSocket(wsUrl());
      this.ws = ws;
      const to = setTimeout(() => reject(new Error("timeout na sinalização")), 8000);
      ws.onopen = () => {
        ws.send(JSON.stringify({ t: "join", channel: channelId, user: this.me, token: getToken() }));
        clearTimeout(to);
        resolve();
      };
      ws.onerror = () => { clearTimeout(to); reject(new Error("falha ao conectar na sinalização")); };
      ws.onmessage = (ev) => this.onSignalMessage(ev);
      ws.onclose = () => this.teardown();
    });

    // níveis de áudio (VAD simples por RMS)
    this.levelTimer = setInterval(() => this.tickLevels(), 120);
  }

  private onSignalMessage(ev: MessageEvent) {
    let msg: any;
    try { msg = JSON.parse(String(ev.data)); } catch { return; }
    if (msg.t === "peers") {
      this.peers = new Set(msg.users ?? []);
      for (const id of this.peers) this.createPeer(id);
      // sou o recém-chegado: ofereço conexão pra todos
      for (const id of this.peers) void this.negotiate(id);
      this.cb.onPeers(this.peerIds);
    } else if (msg.t === "join") {
      if (msg.user && !this.peers.has(msg.user)) {
        this.peers.add(msg.user);
        this.createPeer(msg.user);
        this.cb.onPeers(this.peerIds);
      }
    } else if (msg.t === "leave") {
      this.dropPeer(msg.user);
      this.cb.onPeers(this.peerIds);
    } else if (msg.t === "media" && msg.user) {
      const st = this.mediaState.get(msg.user) ?? { cam: false, screen: false };
      const kind: "cam" | "screen" | null = msg.kind === "cam" ? "cam" : msg.kind === "screen" ? "screen" : null;
      if (kind) {
        st[kind] = !!msg.on;
        this.mediaState.set(msg.user, st);
        this.cb.onMediaState(msg.user, kind, !!msg.on);
      }
    } else if (msg.t === "presence") {
      this.cb.onPresence?.(msg.rooms ?? {});
    } else if (msg.t === "error") {
      this.cb.onError?.(msg.error ?? "erro de sinalização");
    } else if (msg.t === "sig" && msg.from) {
      void this.onRemoteSignal(msg.from, msg.data);
    }
  }

  /* ---------------- WebRTC mesh ---------------- */

  private sendSig(to: string, data: unknown) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ t: "sig", to, data }));
    }
  }

  private createPeer(remoteId: string) {
    if (this.pcs.has(remoteId)) return;
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const st: PCState = { pc, polite: this.me < remoteId, makingOffer: false, ignoreOffer: false };
    this.pcs.set(remoteId, st);

    // envia áudio local (+ câmera/tela se estiverem ativos)
    for (const track of this.localStream?.getTracks() ?? []) pc.addTrack(track, this.localStream!);
    if (this.camTrack && this.camStream) {
      this.camSenders.set(remoteId, pc.addTrack(this.camTrack, this.camStream));
    }
    if (this.shareTrack) {
      const sender = pc.addTrack(this.shareTrack, this.shareStream!);
      this.shareSenders.set(remoteId, sender);
    }
    for (const track of this.shareStream?.getAudioTracks() ?? []) {
      pc.addTrack(track, this.shareStream!);
    }

    pc.onicecandidate = (e) => {
      if (e.candidate) this.sendSig(remoteId, { candidate: e.candidate.toJSON() });
    };
    pc.ontrack = (e) => {
      const track = e.track;
      if (track.kind === "video") {
        const kind = this.classifyVideo(remoteId, track);
        const map = kind === "cam" ? this.remoteCam : this.remoteScreen;
        let vs = map.get(remoteId);
        if (!vs) {
          vs = new MediaStream();
          map.set(remoteId, vs);
        }
        if (!vs.getTracks().includes(track)) vs.addTrack(track);
        this.pushRemoteMedia(remoteId);
        return;
      }
      const stream = e.streams[0] ?? new MediaStream([track]);
      const prev = this.remoteStreams.get(remoteId);
      if (prev) {
        for (const t of prev.getTracks()) if (!stream.getTracks().includes(t)) prev.removeTrack(t);
        for (const t of stream.getTracks()) if (!prev.getTracks().includes(t)) prev.addTrack(t);
      } else {
        this.remoteStreams.set(remoteId, stream);
      }
      this.ensureRemoteAudio(remoteId, this.remoteStreams.get(remoteId)!);
      this.ensureRemoteAnalyser(remoteId, this.remoteStreams.get(remoteId)!);
    };
    pc.onnegotiationneeded = async () => {
      try {
        st.makingOffer = true;
        await pc.setLocalDescription();
        this.sendSig(remoteId, { description: pc.localDescription?.toJSON() });
      } catch { /* ignore */ } finally {
        st.makingOffer = false;
      }
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed" || pc.connectionState === "closed") {
        // tenta recuperar uma vez
        if (pc.connectionState === "failed") void this.negotiate(remoteId).catch(() => {});
      }
    };
  }

  private async negotiate(remoteId: string) {
    const st = this.pcs.get(remoteId);
    if (!st || st.pc.signalingState !== "stable") return;
    try {
      st.makingOffer = true;
      await st.pc.setLocalDescription();
      this.sendSig(remoteId, { description: st.pc.localDescription?.toJSON() });
    } catch { /* ignore */ } finally {
      st.makingOffer = false;
    }
  }

  private async onRemoteSignal(from: string, data: any) {
    let st = this.pcs.get(from);
    if (!st) {
      if (!this.peers.has(from)) return;
      this.createPeer(from);
      st = this.pcs.get(from)!;
    }
    const { pc } = st;
    try {
      const description = data?.description;
      if (description) {
        const collision =
          description.type === "offer" && (st.makingOffer || pc.signalingState !== "stable");
        st.ignoreOffer = !st.polite && collision;
        if (st.ignoreOffer) return;
        await pc.setRemoteDescription(description);
        if (description.type === "offer") {
          await pc.setLocalDescription();
          this.sendSig(from, { description: pc.localDescription?.toJSON() });
        }
      } else if (data?.candidate) {
        try { await pc.addIceCandidate(data.candidate); } catch { /* ignore */ }
      }
    } catch { /* ignore sinal inválido */ }
  }

  /* ---------------- helpers de mídia remota ---------------- */

  /** decide se uma track de vídeo remota é câmera ou tela */
  private classifyVideo(userId: string, track: MediaStreamTrack): "cam" | "screen" {
    const st = track.getSettings() as { width?: number } | undefined;
    const w = st?.width ?? 0;
    if (w > 0) return w >= 1200 ? "screen" : "cam";
    const ms = this.mediaState.get(userId);
    if (ms?.cam && !ms.screen) return "cam";
    if (ms?.screen && !ms.cam) return "screen";
    // fallback: se um dos fluxos já existe, o novo é o outro tipo
    if (this.remoteScreen.has(userId) && !this.remoteCam.has(userId)) return "cam";
    if (this.remoteCam.has(userId) && !this.remoteScreen.has(userId)) return "screen";
    return ms?.screen ? "screen" : "cam";
  }

  private pushRemoteMedia(userId: string) {
    this.cb.onRemoteMedia(userId, {
      cam: this.remoteCam.get(userId) ?? null,
      screen: this.remoteScreen.get(userId) ?? null,
    });
  }

  private sendMedia(kind: "cam" | "screen", on: boolean) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ t: "media", kind, on }));
    }
  }

  private dropPeer(userId: string) {
    this.peers.delete(userId);
    const st = this.pcs.get(userId);
    if (st) { try { st.pc.close(); } catch { /* ignore */ } this.pcs.delete(userId); }
    this.shareSenders.delete(userId);
    this.camSenders.delete(userId);
    const stream = this.remoteStreams.get(userId);
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      this.remoteStreams.delete(userId);
    }
    for (const map of [this.remoteCam, this.remoteScreen]) {
      const vs = map.get(userId);
      if (vs) {
        vs.getTracks().forEach((t) => { try { t.stop(); } catch { /* ignore */ } });
        map.delete(userId);
      }
    }
    this.mediaState.delete(userId);
    const audio = this.remoteAudio.get(userId);
    if (audio) { audio.srcObject = null; audio.remove(); this.remoteAudio.delete(userId); }
    this.analysers.delete(userId);
    this.cb.onRemoteMedia(userId, null);
  }

  /* ---------------- áudio remoto ---------------- */

  private ensureRemoteAudio(userId: string, stream: MediaStream) {
    if (this.remoteAudio.has(userId)) return;
    const audio = new Audio();
    audio.autoplay = true;
    audio.srcObject = stream;
    audio.muted = !!(this as any)._deafened;
    audio.play().catch(() => {});
    this.remoteAudio.set(userId, audio);
  }

  private ensureRemoteAnalyser(userId: string, stream: MediaStream) {
    if (this.analysers.has(userId) || !this.audioCtx) return;
    const track = stream.getAudioTracks()[0];
    if (!track) return;
    const an = this.audioCtx.createAnalyser();
    an.fftSize = 512;
    this.audioCtx.createMediaStreamSource(new MediaStream([track])).connect(an);
    this.analysers.set(userId, an);
  }

  private tickLevels() {
    const out: Record<string, number> = {};
    const buf = new Uint8Array(512);
    for (const [id, an] of this.analysers) {
      an.getByteTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) {
        const v = (buf[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / buf.length);
      out[id] = Math.min(1, rms * 6);
    }
    this.cb.onLevels(out);
  }

  /* ---------------- controles ---------------- */

  setMuted(muted: boolean) {
    const track = this.localProcessed?.getAudioTracks()[0] ?? this.localRaw?.getAudioTracks()[0];
    if (track) track.enabled = !muted;
  }

  setDeafened(deafened: boolean) {
    for (const [, a] of this.remoteAudio) a.muted = deafened;
    (this as any)._deafened = deafened;
  }

  setSensitivity(v: number) {
    if (this.gainNode && this.audioCtx) {
      this.gainNode.gain.setTargetAtTime(v, this.audioCtx.currentTime, 0.05);
    }
  }

  async startShare(q: ShareQuality): Promise<void> {
    if (this.shareTrack) await this.stopShare();
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: {
        width: { ideal: q.w },
        height: { ideal: q.h },
        frameRate: { ideal: q.fps, max: q.fps },
      },
      audio: true,
    });
    // aplica a resolução/fps escolhidos no track real (o browser captura na resolução nativa)
    const vt0 = stream.getVideoTracks()[0];
    if (vt0) {
      try {
        await vt0.applyConstraints({
          width: { ideal: q.w },
          height: { ideal: q.h },
          frameRate: { ideal: q.fps, max: q.fps },
        } as any);
      } catch { /* constraint não suportada — segue com a nativa */ }
    }
    (stream as any).qualityKey = q.key;
    this.shareStream = stream;
    this.shareTrack = stream.getVideoTracks()[0] ?? null;
    const vt = stream.getVideoTracks()[0];
    if (vt) {
      vt.addEventListener("ended", () => void this.stopShare());
    }
    for (const [remoteId, st] of this.pcs) {
      const sender = st.pc.addTrack(this.shareTrack!, stream);
      this.shareSenders.set(remoteId, sender);
      for (const t of stream.getAudioTracks()) st.pc.addTrack(t, stream);
    }
    this.sendMedia("screen", true);
  }

  async startCamera(): Promise<void> {
    if (this.camTrack) return;
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 960, max: 960 },
        height: { ideal: 540, max: 540 },
        frameRate: { ideal: 24, max: 30 },
      },
      audio: false,
    });
    this.camStream = stream;
    this.camTrack = stream.getVideoTracks()[0] ?? null;
    if (!this.camTrack) {
      stream.getTracks().forEach((t) => t.stop());
      this.camStream = null;
      return;
    }
    for (const [remoteId, st] of this.pcs) {
      this.camSenders.set(remoteId, st.pc.addTrack(this.camTrack, stream));
    }
    this.sendMedia("cam", true);
  }

  async stopCamera() {
    if (!this.camTrack) return;
    for (const [remoteId, sender] of this.camSenders) {
      try { sender.track && this.pcs.get(remoteId)?.pc.removeTrack(sender); } catch { /* ignore */ }
    }
    this.camSenders.clear();
    this.camStream?.getTracks().forEach((t) => t.stop());
    this.camStream = null;
    this.camTrack = null;
    this.sendMedia("cam", false);
  }

  async stopShare() {
    if (!this.shareStream) return;
    for (const [remoteId, sender] of this.shareSenders) {
      try { sender.track && this.pcs.get(remoteId)?.pc.removeTrack(sender); } catch { /* ignore */ }
    }
    this.shareSenders.clear();
    this.shareStream.getTracks().forEach((t) => t.stop());
    this.shareStream = null;
    this.shareTrack = null;
    this.sendMedia("screen", false);
    // onnegotiationneeded dos peers dispara sozinho após removeTrack
  }

  leave() {
    this.closed = true;
    try { this.ws?.send(JSON.stringify({ t: "leave" })); } catch { /* ignore */ }
    this.teardown();
  }

  private teardown() {
    if (this.levelTimer) clearInterval(this.levelTimer);
    this.levelTimer = null;
    for (const [, st] of this.pcs) { try { st.pc.close(); } catch { /* ignore */ } }
    this.pcs.clear();
    this.peers.clear();
    this.localProcessed?.getTracks().forEach((t) => t.stop());
    this.localRaw?.getTracks().forEach((t) => t.stop());
    this.localProcessed = null;
    this.localRaw = null;
    this.shareStream?.getTracks().forEach((t) => t.stop());
    this.shareStream = null;
    this.shareTrack = null;
    this.shareSenders.clear();
    this.camStream?.getTracks().forEach((t) => t.stop());
    this.camStream = null;
    this.camTrack = null;
    this.camSenders.clear();
    this.remoteCam.clear();
    this.remoteScreen.clear();
    this.mediaState.clear();
    for (const [, a] of this.remoteAudio) { a.srcObject = null; a.remove(); }
    this.remoteAudio.clear();
    this.remoteStreams.clear();
    this.analysers.clear();
    void this.audioCtx?.close().catch(() => {});
    this.audioCtx = null;
    this.ws?.close();
    this.ws = null;
  }
}
