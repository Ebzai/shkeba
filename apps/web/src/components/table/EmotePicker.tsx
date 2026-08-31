"use client";

import React, { useState, useEffect } from "react";
import { LIBYAN_EMOTES_WHITELIST } from "@shkeba/protocol";
import { useGameSocket } from "../../contexts/SocketContext";

export function EmotePicker() {
  const { sendEmote } = useGameSocket();
  const [isOpen, setIsOpen] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleSelectEmote = (emote: string) => {
    if (cooldown > 0) return;
    sendEmote(emote);
    setCooldown(3); // 3 seconds cooldown
    setIsOpen(false);
  };

  return (
    <div className="emote-picker-container" style={{ position: "relative", zIndex: 40 }}>
      <button
        type="button"
        className="btn-glass emote-trigger-btn"
        onClick={() => setIsOpen((prev) => !prev)}
        title="ردود أفعال وعبارات ليبية"
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          padding: "8px 14px",
          borderRadius: "24px",
          background: "rgba(15, 23, 42, 0.85)",
          border: "1px solid rgba(212, 175, 55, 0.4)",
          color: "#f8fafc",
          cursor: "pointer",
          fontSize: "0.9rem",
          fontWeight: 600,
          boxShadow: "0 4px 15px rgba(0, 0, 0, 0.3)",
          backdropFilter: "blur(8px)",
          transition: "all 0.2s ease",
        }}
      >
        <span>💬</span>
        <span>تفاعل</span>
        {cooldown > 0 && (
          <span
            style={{
              fontSize: "0.75rem",
              background: "rgba(239, 68, 68, 0.8)",
              padding: "2px 6px",
              borderRadius: "10px",
            }}
          >
            {cooldown}s
          </span>
        )}
      </button>

      {isOpen && (
        <div
          className="emote-menu-popup"
          style={{
            position: "absolute",
            bottom: "100%",
            left: 0,
            marginBottom: "10px",
            width: "280px",
            maxHeight: "320px",
            overflowY: "auto",
            background: "rgba(15, 23, 42, 0.95)",
            border: "1px solid rgba(212, 175, 55, 0.5)",
            borderRadius: "16px",
            padding: "12px",
            boxShadow: "0 10px 25px rgba(0, 0, 0, 0.6)",
            backdropFilter: "blur(12px)",
            display: "flex",
            flexDirection: "column",
            gap: "6px",
            animation: "fadeIn 0.2s ease-out",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
              paddingBottom: "6px",
              marginBottom: "4px",
            }}
          >
            <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#d4af37" }}>
              عبارات ليبية ورموز
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              style={{
                background: "transparent",
                border: "none",
                color: "#94a3b8",
                cursor: "pointer",
                fontSize: "1rem",
              }}
            >
              ✕
            </button>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr",
              gap: "4px",
            }}
          >
            {LIBYAN_EMOTES_WHITELIST.map((emote, idx) => (
              <button
                key={idx}
                type="button"
                disabled={cooldown > 0}
                onClick={() => handleSelectEmote(emote)}
                style={{
                  textAlign: "right",
                  padding: "8px 12px",
                  borderRadius: "8px",
                  background: "rgba(30, 41, 59, 0.7)",
                  border: "1px solid rgba(255, 255, 255, 0.05)",
                  color: "#f1f5f9",
                  fontSize: "0.88rem",
                  fontWeight: 500,
                  cursor: cooldown > 0 ? "not-allowed" : "pointer",
                  opacity: cooldown > 0 ? 0.6 : 1,
                  transition: "background 0.15s ease",
                }}
                onMouseEnter={(e) => {
                  if (cooldown === 0) e.currentTarget.style.background = "rgba(212, 175, 55, 0.25)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "rgba(30, 41, 59, 0.7)";
                }}
              >
                {emote}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
