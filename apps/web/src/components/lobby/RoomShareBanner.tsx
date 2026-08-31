"use client";

import React, { useState } from "react";
import { useToast } from "../../contexts/ToastContext";
import { Button } from "../ui/Button";

export interface RoomShareBannerProps {
  roomCode: string;
  playerCount: number;
  maxPlayers?: number;
}

async function copyTextFallback(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback to execCommand below
    }
  }

  if (typeof document !== "undefined") {
    try {
      const textArea = document.createElement("textarea");
      textArea.value = text;
      textArea.style.position = "fixed";
      textArea.style.left = "-999999px";
      textArea.style.top = "-999999px";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const success = document.execCommand("copy");
      document.body.removeChild(textArea);
      return success;
    } catch {
      return false;
    }
  }
  return false;
}

export function RoomShareBanner({
  roomCode,
  playerCount,
  maxPlayers = 4,
}: RoomShareBannerProps) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    const ok = await copyTextFallback(roomCode);
    if (ok) {
      setCopied(true);
      showToast(`تم نسخ رمز الغرفة: ${roomCode}`, "success");
      setTimeout(() => setCopied(false), 2500);
    } else {
      showToast("تعذر النسخ إلى الحافظة تلقائياً", "warning");
    }
  };

  const handleShareLink = async () => {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/lobby/${roomCode}`;
    const text = `انضم إلى مباراتي في لعبة الشكبة الليبية! رمز الغرفة: ${roomCode}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: "الشكبة الليبية",
          text,
          url,
        });
        return;
      } catch {
        // User dismissed share dialog or fallback
      }
    }

    const ok = await copyTextFallback(url);
    if (ok) {
      showToast("تم نسخ رابط الغرفة بنجاح!", "success");
    } else {
      showToast("تعذر نسخ الرابط", "warning");
    }
  };

  return (
    <div className="room-share-banner" dir="rtl">
      <div className="room-code-section">
        <span className="room-code-label">رمز الغرفة:</span>
        <div className="room-code-box">
          <span className="room-code-digits">{roomCode}</span>
          <Button
            size="sm"
            variant={copied ? "primary" : "gold"}
            onClick={handleCopyCode}
            aria-label="نسخ رمز الغرفة"
          >
            {copied ? "تم النسخ ✓" : "نسخ الرمز 📋"}
          </Button>
        </div>
      </div>

      <div className="room-progress-section">
        <div className="player-count-info">
          <span className="count-label">اللاعبون المتواجدون:</span>
          <span className="count-value">
            {playerCount} / {maxPlayers}
          </span>
        </div>
        <div className="progress-bar-track" role="progressbar" aria-valuenow={playerCount} aria-valuemin={0} aria-valuemax={maxPlayers}>
          <div
            className="progress-bar-fill"
            style={{ width: `${(playerCount / maxPlayers) * 100}%` }}
          />
        </div>
      </div>

      <div className="room-share-actions">
        <Button size="sm" variant="outline" onClick={handleShareLink} aria-label="مشاركة رابط الغرفة">
          مشاركة الرابط 🔗
        </Button>
      </div>
    </div>
  );
}
