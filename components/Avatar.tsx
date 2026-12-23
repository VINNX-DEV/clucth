import type { User } from "@/lib/types";
import { DECORATIONS } from "@/lib/shop";

export function Avatar({ user, size = 40 }: { user: User; size?: number }) {
  const frame = user.frame ? DECORATIONS[user.frame] : null;
  const inner = <AvatarInner user={user} size={size} />;
  if (!frame || frame.kind !== "frame") return inner;
  return (
    <div
      className="shrink-0 rounded-full p-[2.5px]"
      style={{
        width: size + 5,
        height: size + 5,
        background: frame.gradient,
        boxShadow: `0 0 ${size * 0.35}px ${frame.glow}66`,
      }}
    >
      {inner}
    </div>
  );
}

function AvatarInner({ user, size = 40 }: { user: User; size?: number }) {
  const ring = user.accent ?? user.color;
  const isVideo = !!user.avatar && user.avatar.startsWith("data:video");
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
