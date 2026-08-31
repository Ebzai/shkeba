"use client";

import React from "react";
import type { ConnectionStatus } from "../../contexts/SocketContext";

export interface ConnectionBannerProps {
  connectionStatus: ConnectionStatus;
  isPaused: boolean;
  pausedPlayerId: string | null;
  gracePeriodSeconds: number | null;
}

export function ConnectionBanner({
  connectionStatus,
  isPaused,
  gracePeriodSeconds,
}: ConnectionBannerProps) {
  if (connectionStatus === "connected" && !isPaused) return null;

  if (isPaused) {
    return (
      <div className="connection-floating-banner banner-paused animate-slide-down" dir="rtl">
        <div className="banner-icon">⏸️</div>
        <div className="banner-text-block">
          <strong className="banner-title">المباراة متوقفة مؤقتاً</strong>
          <span className="banner-desc">
            انقطع اتصال أحد اللاعبين. في انتظار إعادة اتصاله...
          </span>
        </div>
        {gracePeriodSeconds !== null && (
          <div className="countdown-pill">
            <span className="countdown-number">{gracePeriodSeconds}</span>
            <span className="countdown-unit">ثانية متبقية</span>
          </div>
        )}
      </div>
    );
  }

  if (connectionStatus === "reconnecting" || connectionStatus === "connecting") {
    return (
      <div className="connection-floating-banner banner-warning animate-slide-down" dir="rtl">
        <div className="banner-icon animate-spin">🔄</div>
        <div className="banner-text-block">
          <strong className="banner-title">جاري إعادة الاتصال بالخادم...</strong>
          <span className="banner-desc">يرجى الانتظار، سيتم استئناف اللعبة تلقائياً.</span>
        </div>
      </div>
    );
  }

  if (connectionStatus === "error" || connectionStatus === "disconnected") {
    return (
      <div className="connection-floating-banner banner-error animate-slide-down" dir="rtl">
        <div className="banner-icon">⚠️</div>
        <div className="banner-text-block">
          <strong className="banner-title">انقطع الاتصال بخادم اللعبة</strong>
          <span className="banner-desc">تحقق من اتصال الإنترنت أو خادم اللعبة.</span>
        </div>
      </div>
    );
  }

  return null;
}
