import type { User } from "@/lib/types";
import { cosmeticById } from "@/lib/cosmetics";
import "./effects.css";

const isUrl = (v?: string | null) => !!v && (v.startsWith("http") || v.startsWith("/") || v.startsWith("data:"));

export function Avatar({ user, size = 40 }: { user: User | null | undefined; size?: number }) {
  if (!user) {
    return <div className="shrink-0 rounded-full border border-edge bg-panel-2" style={{ width: size, height: size }} />;
  }
  const ring = user.accent ?? user.color;
  const isVideo = !!user.avatar && user.avatar.startsWith("data:video");
  const KNOWN_FRAMES = ["neon", "fogo", "glitch", "ouro", "arcoiris"];
  const frameCls = user.frame && KNOWN_FRAMES.includes(user.frame) ? `av-frame av-frame-${user.frame}` : "";
  const frameAsset = user.frame && !KNOWN_FRAMES.includes(user.frame) ? (isUrl(user.frame) ? user.frame : cosmeticById(user.frame)?.image) : null;
  const decoSrc = user.decoOverlay ? (isUrl(user.decoOverlay) ? user.decoOverlay : cosmeticById(user.decoOverlay)?.image) : null;
  const frameOverlay = frameAsset ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={frameAsset} alt="" className="pointer-events-none absolute -inset-[18%] z-10 h-[136%] w-[136%] max-w-none object-contain" />
  ) : null;
  const overlay = decoSrc ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={decoSrc} alt="" className="pointer-events-none absolute -inset-[22%] z-20 h-[144%] w-[144%] max-w-none object-contain" />
  ) : null;
  if (user.avatar && isVideo) {
    return (
      <div className="relative shrink-0 overflow-hidden rounded-full" style={{ width: size, height: size }}>
        <video
          src={user.avatar}
          autoPlay
          muted
          loop
          playsInline
          className="h-full w-full object-cover"
          style={{ border: `1.5px solid ${ring}88`, boxShadow: `0 0 10px ${ring}55` }}
        />
        {frameCls && <span className={frameCls} />}
        {frameOverlay}
        {overlay}
        <StatusDot status={user.status} size={size} />
      </div>
    );
  }
  if (user.avatar) {
    return (
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={user.avatar}
          alt={user.displayName}
          className="h-full w-full rounded-full object-cover"
          style={{ border: `1.5px solid ${ring}88`, boxShadow: `0 0 10px ${ring}55` }}
        />
        {frameCls && <span className={frameCls} />}
        {frameOverlay}
        {overlay}
        <StatusDot status={user.status} size={size} />
      </div>
    );
  }

  const initials = user.displayName
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <div
        className="flex h-full w-full items-center justify-center rounded-full font-display font-bold"
        style={{
          background: `linear-gradient(135deg, ${user.color}33, ${user.color}11)`,
          border: `1.5px solid ${user.color}88`,
          color: user.color,
          fontSize: size * 0.38,
          boxShadow: `0 0 10px ${user.color}55`,
        }}
      >
        {initials}
      </div>
      {frameCls && <span className={frameCls} />}
      {frameOverlay}
      {overlay}
      <StatusDot status={user.status} size={size} />
    </div>
  );
}

function StatusDot({ status, size }: { status: User["status"]; size: number }) {
  return (
    <span
      className="absolute -bottom-0.5 -right-0.5 rounded-full border-2 border-void"
      style={{
        width: size * 0.32,
        height: size * 0.32,
        background:
          status === "online"
            ? "#e8e8e8"
            : status === "idle"
              ? "#8a8a8a"
              : status === "dnd"
                ? "#ff4d5e"
                : "#333333",
        boxShadow:
          status === "online"
            ? "0 0 6px #e8e8e8"
            : status === "idle"
              ? "0 0 6px #8a8a8a"
              : "none",
      }}
    />
  );
}
