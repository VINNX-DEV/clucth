/** Fundo 3D monocromático: cubo wireframe + chão em perspectiva + orbes prateados + chuva de dados */
export default function Bg3D({ cube = true }: { cube?: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* orbes metálicos */}
      <div
        className="bg3d-orb"
        style={{
          width: 460, height: 460, top: "-12%", left: "5%",
          background: "radial-gradient(circle at 35% 35%, rgba(255,255,255,0.18), rgba(255,255,255,0.04) 55%, transparent 75%)",
        }}
      />
      <div
        className="bg3d-orb"
        style={{
          width: 380, height: 380, bottom: "-8%", right: "4%",
          background: "radial-gradient(circle at 60% 40%, rgba(255,255,255,0.15), rgba(255,255,255,0.03) 55%, transparent 75%)",
          animationDelay: "-3s",
        }}
      />
      <div
        className="bg3d-orb"
        style={{
          width: 220, height: 220, top: "30%", left: "58%",
          background: "radial-gradient(circle at 40% 40%, rgba(255,255,255,0.12), transparent 70%)",
          animationDelay: "-6s",
        }}
      />

      {/* cubo wireframe 3D */}
      {cube && (
        <div className="cube-scene" style={{ right: "12%", top: "18%", width: 0, height: 0 }}>
          <div className="cube" style={{ marginLeft: -45, marginTop: -45 }}>
            <div className="cube-face front" />
            <div className="cube-face back" />
            <div className="cube-face right" />
            <div className="cube-face left" />
            <div className="cube-face top" />
            <div className="cube-face bottom" />
          </div>
        </div>
      )}

      {/* chão grid 3D (duas camadas) */}
      <div className="bg3d-floor" />
      <div
        className="bg3d-floor"
        style={{
          height: "45%",
          bottom: "-4%",
          backgroundSize: "34px 34px",
          opacity: 0.5,
          animationDuration: "3.5s",
          animationDirection: "reverse",
        }}
      />

      {/* brilho rotativo */}
      <div className="bg3d-sheen" />
      {/* vinheta */}
      <div className="crt-vignette absolute inset-0" />
    </div>
  );
}
