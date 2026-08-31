"use client";

import React, { useEffect, useState } from "react";

interface TurnTimerRingProps {
  isActive: boolean;
  durationSeconds?: number;
  size?: number;
}

export function TurnTimerRing({
  isActive,
  durationSeconds = 25,
  size = 72,
}: TurnTimerRingProps) {
  const [timeLeft, setTimeLeft] = useState(durationSeconds);
  const strokeWidth = 3.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  useEffect(() => {
    if (!isActive) {
      setTimeLeft(durationSeconds);
      return;
    }

    setTimeLeft(durationSeconds);
    const startTime = Date.now();

    const interval = setInterval(() => {
      const elapsed = (Date.now() - startTime) / 1000;
      const remaining = Math.max(0, durationSeconds - elapsed);
      setTimeLeft(remaining);

      if (remaining <= 0) {
        clearInterval(interval);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [isActive, durationSeconds]);

  if (!isActive) return null;

  const progress = timeLeft / durationSeconds;
  const strokeDashoffset = circumference - progress * circumference;
  const isUrgent = timeLeft <= 7;

  return (
    <div
      className="turn-timer-ring-wrapper"
      style={{
        position: "absolute",
        top: `-${strokeWidth}px`,
        left: `-${strokeWidth}px`,
        width: `${size}px`,
        height: `${size}px`,
        pointerEvents: "none",
        zIndex: 10,
      }}
    >
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        {/* Background faint track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255, 255, 255, 0.15)"
          strokeWidth={strokeWidth}
        />
        {/* Animated active progress stroke */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={isUrgent ? "#ef4444" : "#10b981"}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          style={{
            transition: "stroke-dashoffset 0.1s linear, stroke 0.3s ease",
            filter: isUrgent
              ? "drop-shadow(0 0 6px rgba(239, 68, 68, 0.8))"
              : "drop-shadow(0 0 6px rgba(16, 185, 129, 0.8))",
          }}
        />
      </svg>
    </div>
  );
}
