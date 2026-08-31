"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useGameSocket } from "../contexts/SocketContext";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { UserProfileBadge } from "../components/auth/UserProfileBadge";
import { Button } from "../components/ui/Button";
import { CardComponent } from "../components/cards/CardComponent";
import { CardBack } from "../components/cards/CardBack";
import { LIBYAN_RULES_SUMMARY, APP_NAME_AR, APP_TAGLINE_AR } from "../lib/constants";

export default function HomePage() {
  const router = useRouter();
  const { user } = useAuth();
  const { createRoom, joinRoom, roomDetail, connectionStatus } = useGameSocket();
  const { showToast } = useToast();

  const [roomCodeInput, setRoomCodeInput] = useState("");
  const [selectedMode, setSelectedMode] = useState<"1v1" | "2v2">("1v1");
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [activeTab, setActiveTab] = useState<"play" | "rules">("play");

  // If already in a room, redirect to lobby or game
  useEffect(() => {
    if (roomDetail?.roomCode) {
      if (roomDetail.status === "in_match") {
        router.push(`/game/${roomDetail.roomCode}`);
      } else {
        router.push(`/lobby/${roomDetail.roomCode}`);
      }
    }
  }, [roomDetail, router]);

  const handleCreateRoom = async () => {
    if (isCreating || isJoining) return;
    if (connectionStatus !== "connected") {
      showToast("جاري الاتصال بالخادم، يرجى الانتظار ثوانٍ...", "warning");
      return;
    }
    try {
      setIsCreating(true);
      await createRoom(selectedMode);
    } catch {
      showToast("حدث خطأ أثناء إنشاء الغرفة", "error");
    } finally {
      setTimeout(() => setIsCreating(false), 2000);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isJoining || isCreating) return;
    const cleanCode = roomCodeInput.trim().toUpperCase();
    if (!cleanCode || cleanCode.length < 3) {
      showToast("يرجى إدخال رمز غرفة صحيح (3 أحرف أو أرقام على الأقل)", "warning");
      return;
    }
    if (connectionStatus !== "connected") {
      showToast("جاري الاتصال بالخادم، يرجى الانتظار ثوانٍ...", "warning");
      return;
    }

    try {
      setIsJoining(true);
      await joinRoom(cleanCode);
    } catch {
      showToast("تعذر الانضمام إلى الغرفة", "error");
    } finally {
      setTimeout(() => setIsJoining(false), 2000);
    }
  };

  return (
    <div className="home-container" dir="rtl">
      {/* Top Navbar */}
      <header className="home-navbar">
        <div className="brand-logo-cluster">
          <span className="brand-icon">🎴</span>
          <div className="brand-titles">
            <h1 className="brand-title">{APP_NAME_AR}</h1>
            <span className="brand-badge">1 ضد 1 أو 2 ضد 2 أونلاين</span>
          </div>
        </div>

        <div className="nav-profile-area">
          <UserProfileBadge />
        </div>
      </header>

      {/* Main Hero & Action Area */}
      <main className="home-main-content">
        <section className="hero-showcase-section">
          <div className="hero-text-block">
            <h2 className="hero-headline">
              العب الشكبة الليبية الأصلية <span className="text-gold">مباشرة مع أصدقائك</span>
            </h2>
            <p className="hero-description">{APP_TAGLINE_AR}</p>
          </div>

          {/* Decorative Libyan Cards Fan */}
          <div className="hero-cards-fan" aria-hidden="true">
            <div className="fan-card fan-card-1">
              <CardComponent cardId="dinari-7" size="md" showSpecialBadge={true} />
            </div>
            <div className="fan-card fan-card-2">
              <CardComponent cardId="dinari-1" size="md" />
            </div>
            <div className="fan-card fan-card-3">
              <CardComponent cardId="spati-king" size="md" />
            </div>
            <div className="fan-card fan-card-4">
              <CardBack size="md" />
            </div>
          </div>
        </section>

        {/* Tab Navigation */}
        <nav className="home-tabs-nav" aria-label="أقسام الصفحة">
          <button
            className={`tab-btn ${activeTab === "play" ? "tab-active" : ""}`}
            onClick={() => setActiveTab("play")}
          >
            🎮 بدء اللعب والغرف
          </button>
          <button
            className={`tab-btn ${activeTab === "rules" ? "tab-active" : ""}`}
            onClick={() => setActiveTab("rules")}
          >
            📜 قواعد ونقاط الشكبة
          </button>
        </nav>

        {/* Tab 1: Play & Rooms */}
        {activeTab === "play" && (
          <section className="rooms-action-grid animate-fade-in">
            {/* Create Room Card */}
            <div className="action-card create-room-card">
              <div className="action-card-icon">➕</div>
              <h3 className="action-card-title">إنشاء غرفة جديدة</h3>
              <p className="action-card-desc">
                اختر نمط اللعب وأنشئ طاولة خاصة لمشاركة الرمز مع أصدقائك.
              </p>

              {/* Game Mode Selector */}
              <div className="mode-selection-group mb-4" style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
                <button
                  type="button"
                  onClick={() => setSelectedMode("1v1")}
                  style={{
                    flex: 1,
                    padding: "10px 12px",
                    borderRadius: "10px",
                    border: selectedMode === "1v1" ? "2px solid #eab308" : "1px solid rgba(255,255,255,0.15)",
                    background: selectedMode === "1v1" ? "rgba(234, 179, 8, 0.18)" : "rgba(0,0,0,0.25)",
                    color: selectedMode === "1v1" ? "#fef08a" : "#cbd5e1",
                    fontWeight: selectedMode === "1v1" ? "bold" : "normal",
                    cursor: "pointer",
                    transition: "all 0.2s ease",
                    fontSize: "0.92rem",
                  }}
                >
                  ⚔️ 1 ضد 1 (لاعبان)
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedMode("2v2")}
                  style={{
                    flex: 1,
                    padding: "10px 12px",
                    borderRadius: "10px",
                    border: selectedMode === "2v2" ? "2px solid #eab308" : "1px solid rgba(255,255,255,0.15)",
                    background: selectedMode === "2v2" ? "rgba(234, 179, 8, 0.18)" : "rgba(0,0,0,0.25)",
                    color: selectedMode === "2v2" ? "#fef08a" : "#cbd5e1",
                    fontWeight: selectedMode === "2v2" ? "bold" : "normal",
                    cursor: "pointer",
                    transition: "all 0.2s ease",
                    fontSize: "0.92rem",
                  }}
                >
                  👥 2 ضد 2 (4 لاعبين)
                </button>
              </div>

              <Button
                variant="gold"
                size="lg"
                onClick={handleCreateRoom}
                isLoading={isCreating}
                disabled={connectionStatus === "connecting" || isCreating}
                className="w-full"
              >
                {selectedMode === "1v1" ? "إنشاء غرفة 1 ضد 1 ⚔️" : "إنشاء غرفة 2 ضد 2 👥"}
              </Button>
            </div>

            {/* Join Room Card */}
            <div className="action-card join-room-card">
              <div className="action-card-icon">🚪</div>
              <h3 className="action-card-title">الانضمام إلى غرفة</h3>
              <p className="action-card-desc">
                أدخل رمز الغرفة المكون من أرقام أو حروف للانضمام إلى طاولة موجودة.
              </p>
              <form onSubmit={handleJoinRoom} className="join-room-form">
                <input
                  type="text"
                  className="room-code-input"
                  placeholder="مثال: ABC123"
                  value={roomCodeInput}
                  onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                  maxLength={10}
                  required
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  isLoading={isJoining}
                  disabled={connectionStatus === "connecting" || isJoining}
                  className="w-full"
                >
                  الانضمام للغرفة ↵
                </Button>
              </form>
            </div>
          </section>
        )}

        {/* Tab 2: Rules & Scoring Guide */}
        {activeTab === "rules" && (
          <section className="rules-guide-section animate-fade-in">
            <h3 className="rules-section-title">قواعد وحساب نقاط لعبة الشكبة</h3>
            <div className="rules-cards-list">
              {LIBYAN_RULES_SUMMARY.map((rule, idx) => (
                <div key={idx} className="rule-guide-card">
                  <div className="rule-guide-num">{idx + 1}</div>
                  <div className="rule-guide-content">
                    <h4 className="rule-guide-title">{rule.title}</h4>
                    <p className="rule-guide-desc">{rule.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="home-footer">
        <p>© {new Date().getFullYear()} لعبة الشكبة الليبية — مطابقة لقواعد الشكبة التقليدية 100%</p>
      </footer>
    </div>
  );
}
