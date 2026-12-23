"use client";

import { useEffect, useRef, useState } from "react";
import { SERVER_LEVELS } from "@/lib/levels";
import "./boost-effects.css";

interface BoostEffectsProps {
  eventId: string;
  username: string;
  serverName: string;
  previousLevel: number;
  newLevel: number;
  onDone?: () => void;
}

export default function BoostEffects({
  eventId,
  username,
  serverName,
  previousLevel,
  newLevel,
  onDone,
}: BoostEffectsProps) {
  const [showBoost, setShowBoost] = useState(false);
  const [showLevel, setShowLevel] = useState(false);
  const lastEvent = useRef("");

  useEffect(() => {
    if (!eventId || lastEvent.current === eventId) return;
    lastEvent.current = eventId;

    setShowBoost(true);
    if (newLevel > previousLevel) {
      const t = window.setTimeout(() => setShowLevel(true), 900);
      window.setTimeout(() => {
        setShowLevel(false);
        setShowBoost(false);
        onDone?.();
      }, 7500);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => {
      setShowBoost(false);
      onDone?.();
    }, 5000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  const lvl = SERVER_LEVELS[Math.min(newLevel, SERVER_LEVELS.length - 1)];

  return (
    <>
      {showBoost && (
        <div className="boost-notification">
          <div className="boost-icon">⚡</div>
          <div className="boost-content">
            <strong>SERVIDOR IMPULSIONADO</strong>
            <p>{username} impulsionou {serverName}!</p>
            <span>+1 impulso</span>
          </div>
          <div className="boost-particle">✦</div>
        </div>
      )}

      {showLevel && (
        <div className="level-overlay">
          <div className="level-card">
            <div className="level-glow" />
            <span className="level-caption">NÍVEL {lvl.level} — {lvl.label.toUpperCase()}</span>
            <div className="level-number">{lvl.level}</div>
            <h2>SUBIU DE NÍVEL!</h2>
            <p>{serverName} alcançou o nível {lvl.level}</p>
            <span className="level-boosts">{lvl.label.toUpperCase()}</span>
          </div>
        </div>
      )}
    </>
  );
}
