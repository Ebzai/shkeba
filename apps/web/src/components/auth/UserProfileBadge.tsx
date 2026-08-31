"use client";

import React, { useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { useGameSocket } from "../../contexts/SocketContext";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";

export function UserProfileBadge() {
  const { user, signOut, setUsername } = useAuth();
  const { connectionStatus } = useGameSocket();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [tempName, setTempName] = useState(user?.username || "");

  if (!user) return null;

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (tempName.trim()) {
      setUsername(tempName.trim());
      setIsEditOpen(false);
    }
  };

  const getStatusColor = () => {
    switch (connectionStatus) {
      case "connected":
        return "#10B981"; // Green
      case "connecting":
      case "reconnecting":
        return "#F59E0B"; // Amber
      default:
        return "#EF4444"; // Red
    }
  };

  const getStatusLabel = () => {
    switch (connectionStatus) {
      case "connected":
        return "متصل";
      case "connecting":
        return "جاري الاتصال...";
      case "reconnecting":
        return "إعادة الاتصال...";
      default:
        return "غير متصل";
    }
  };

  return (
    <>
      <div className="user-profile-badge" dir="rtl">
        <div className="user-avatar">
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.username}
              className="user-avatar-img"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span>{user.username.slice(0, 1).toUpperCase()}</span>
          )}
          <span
            className="connection-dot"
            style={{ backgroundColor: getStatusColor() }}
            title={getStatusLabel()}
          />
        </div>
        <div className="user-info">
          <div className="user-name-row">
            <span className="user-name">{user.username}</span>
            {user.isGuest && <span className="guest-pill">زائر</span>}
          </div>
          <span className="user-status-text">{getStatusLabel()}</span>
        </div>
        <button
          className="user-edit-btn"
          onClick={() => {
            setTempName(user.username);
            setIsEditOpen(true);
          }}
          title="تغيير الاسم أو الحساب"
        >
          ⚙️
        </button>
      </div>

      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="الملف الشخصي للاعب"
      >
        <form onSubmit={handleSaveName} className="profile-form">
          <div className="form-group">
            <label htmlFor="player-name-input">اسم اللاعب:</label>
            <input
              id="player-name-input"
              type="text"
              className="text-input"
              value={tempName}
              onChange={(e) => setTempName(e.target.value)}
              maxLength={20}
              placeholder="أدخل اسمك"
              required
            />
          </div>

          <div className="profile-details">
            <div className="detail-row">
              <span>معرّف اللاعب:</span>
              <code>{user.id.slice(0, 12)}...</code>
            </div>
            {user.email && (
              <div className="detail-row">
                <span>البريد الإلكتروني:</span>
                <span>{user.email}</span>
              </div>
            )}
          </div>

          <div className="modal-actions-row" style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            <Button type="submit" variant="gold" style={{ flex: "1 1 45%" }}>
              💾 حفظ الاسم
            </Button>
            {user.isGuest ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  style={{ flex: "1 1 45%" }}
                  onClick={() => {
                    setIsEditOpen(false);
                    window.location.href = "/login";
                  }}
                >
                  🔑 تسجيل الدخول / حساب
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  style={{ width: "100%" }}
                  onClick={async () => {
                    await signOut();
                    setIsEditOpen(false);
                  }}
                >
                  🚪 تسجيل الخروج (إلى صفحة الدخول)
                </Button>
              </>
            ) : (
              <Button
                type="button"
                variant="danger"
                style={{ flex: "1 1 45%" }}
                onClick={async () => {
                  await signOut();
                  setIsEditOpen(false);
                }}
              >
                🚪 تسجيل الخروج
              </Button>
            )}
          </div>
        </form>
      </Modal>
    </>
  );
}
