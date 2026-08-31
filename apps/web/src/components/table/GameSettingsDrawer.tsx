"use client";

import React, { useState } from "react";
import { soundEngine } from "../../lib/audio/sound-engine";
import { RulesReferenceModal } from "./RulesReferenceModal";

export function GameSettingsDrawer() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(soundEngine.getMuted());
  const [isHaptics, setIsHaptics] = useState(soundEngine.getHapticsEnabled());
  const [isRulesOpen, setIsRulesOpen] = useState(false);

  const toggleSound = () => {
    const next = !isMuted;
    soundEngine.setMuted(next);
    setIsMuted(next);
    if (!next) soundEngine.playEmotePopSound();
  };

  const toggleHaptics = () => {
    const next = !isHaptics;
    soundEngine.setHapticsEnabled(next);
    setIsHaptics(next);
    if (next) soundEngine.triggerHaptic("medium");
  };

  return (
    <>
      <div style={{ position: "relative", zIndex: 40 }}>
        <button
          type="button"
          className="btn-glass settings-trigger-btn"
          onClick={() => setIsOpen((prev) => !prev)}
          title="إعدادات اللعبة والقوانين"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            padding: "8px 12px",
            borderRadius: "20px",
            background: "rgba(15, 23, 42, 0.8)",
            border: "1px solid rgba(255, 255, 255, 0.15)",
            color: "#f8fafc",
            cursor: "pointer",
            fontSize: "0.9rem",
            backdropFilter: "blur(8px)",
          }}
        >
          <span>⚙️</span>
          <span>الإعدادات</span>
        </button>

        {isOpen && (
          <div
            className="settings-popup"
            style={{
              position: "absolute",
              top: "100%",
              left: 0,
              marginTop: "8px",
              width: "240px",
              background: "rgba(15, 23, 42, 0.95)",
              border: "1px solid rgba(212, 175, 55, 0.3)",
              borderRadius: "14px",
              padding: "14px",
              boxShadow: "0 10px 25px rgba(0, 0, 0, 0.5)",
              backdropFilter: "blur(12px)",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              animation: "fadeIn 0.2s ease",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
                paddingBottom: "6px",
              }}
            >
              <span style={{ fontSize: "0.9rem", fontWeight: 700, color: "#d4af37" }}>
                إعدادات اللعبة
              </span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#94a3b8",
                  cursor: "pointer",
                }}
              >
                ✕
              </button>
            </div>

            {/* Sound Toggle */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: "0.85rem", color: "#e2e8f0" }}>
                {isMuted ? "🔇 المؤثرات الصوتية: مكتومة" : "🔊 المؤثرات الصوتية: تعمل"}
              </span>
              <button
                type="button"
                onClick={toggleSound}
                style={{
                  padding: "4px 10px",
                  borderRadius: "12px",
                  border: "1px solid rgba(255, 255, 255, 0.2)",
                  background: isMuted ? "rgba(239, 68, 68, 0.3)" : "rgba(16, 185, 129, 0.3)",
                  color: "#f8fafc",
                  cursor: "pointer",
                  fontSize: "0.8rem",
                  fontWeight: 600,
                }}
              >
                {isMuted ? "تشغيل" : "كتم"}
              </button>
            </div>

            {/* Haptics Toggle */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: "0.85rem", color: "#e2e8f0" }}>
                📳 الاهتزاز (Haptics)
              </span>
              <button
                type="button"
                onClick={toggleHaptics}
                style={{
                  padding: "4px 10px",
                  borderRadius: "12px",
                  border: "1px solid rgba(255, 255, 255, 0.2)",
                  background: isHaptics ? "rgba(16, 185, 129, 0.3)" : "rgba(100, 116, 139, 0.3)",
                  color: "#f8fafc",
                  cursor: "pointer",
                  fontSize: "0.8rem",
                  fontWeight: 600,
                }}
              >
                {isHaptics ? "مفعل" : "معطل"}
              </button>
            </div>

            {/* Rules Sheet Button */}
            <button
              type="button"
              className="btn-glass"
              onClick={() => {
                setIsRulesOpen(true);
                setIsOpen(false);
              }}
              style={{
                width: "100%",
                padding: "8px",
                borderRadius: "8px",
                border: "1px solid rgba(212, 175, 55, 0.4)",
                background: "rgba(212, 175, 55, 0.15)",
                color: "#fbbf24",
                fontWeight: 700,
                fontSize: "0.85rem",
                cursor: "pointer",
                textAlign: "center",
              }}
            >
              📜 دليل وقوانين اللعبة
            </button>
          </div>
        )}
      </div>

      <RulesReferenceModal
        isOpen={isRulesOpen}
        onClose={() => setIsRulesOpen(false)}
      />
    </>
  );
}
