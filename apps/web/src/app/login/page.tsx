"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { Button } from "../../components/ui/Button";

function GoogleIcon() {
  return (
    <svg className="google-icon-svg" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { user, signInWithGoogle, signInWithEmail, signUpWithEmail, signInAsGuest } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<"guest" | "login" | "signup">("guest");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsernameInput] = useState("");
  const [guestName, setGuestName] = useState(user?.username || "");
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  // If already authenticated with a real Supabase account, navigate to lobby
  useEffect(() => {
    if (user && !user.isGuest) {
      router.push("/");
    }
  }, [user, router]);

  useEffect(() => {
    if (user?.username && !guestName) {
      setGuestName(user.username);
    }
  }, [user, guestName]);

  const handleGoogleSignIn = async () => {
    if (isGoogleLoading || isLoading) return;
    setIsGoogleLoading(true);
    try {
      const { error } = await signInWithGoogle();
      if (error) {
        showToast(error.message || "تعذر بدء تسجيل الدخول بواسطة Google", "error");
        setIsGoogleLoading(false);
      }
      // On success, Supabase redirects the browser automatically
    } catch {
      showToast("حدث خطأ أثناء الاتصال بخدمة Google", "error");
      setIsGoogleLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isGoogleLoading || isLoading) return;
    setIsLoading(true);

    try {
      if (mode === "login") {
        const { error } = await signInWithEmail(email, password);
        if (error) {
          showToast(error.message || "فشل تسجيل الدخول", "error");
        } else {
          showToast("تم تسجيل الدخول بنجاح!", "success");
          window.location.href = "/";
        }
      } else if (mode === "signup") {
        const { error } = await signUpWithEmail(email, password, username);
        if (error) {
          showToast(error.message || "فشل إنشاء الحساب", "error");
        } else {
          showToast("تم إنشاء الحساب بنجاح! تفقد بريدك الإلكتروني للتأكيد.", "success");
          window.location.href = "/";
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGuestAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isGoogleLoading || isLoading) return;
    const finalName = guestName.trim() || user?.username || `لاعب_${Math.floor(100 + Math.random() * 900)}`;

    setIsLoading(true);
    try {
      await signInAsGuest(finalName);
      showToast(`مرحباً بك يا ${finalName}!`, "success");
      window.location.href = "/";
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-container" dir="rtl">
      <div className="login-card animate-scale-up">
        <div className="login-header">
          <span className="login-brand-icon">🎴</span>
          <h1 className="login-title">الشكبة الليبية</h1>
          <p className="login-subtitle">سجل دخولك أو العب كزائر مباشرة</p>
        </div>

        {/* 1. Google OAuth Button */}
        <div className="google-auth-section">
          <button
            type="button"
            className="google-login-btn"
            onClick={handleGoogleSignIn}
            disabled={isGoogleLoading || isLoading}
            aria-label="المتابعة باستخدام Google"
          >
            {isGoogleLoading ? (
              <>
                <span className="btn-spinner" aria-hidden="true" />
                <span>جاري التحويل إلى Google...</span>
              </>
            ) : (
              <>
                <GoogleIcon />
                <span>المتابعة باستخدام Google</span>
              </>
            )}
          </button>
        </div>

        {/* Divider */}
        <div className="login-divider">
          <span className="login-divider-line" />
          <span className="login-divider-text">أو عبر الطرق التالية</span>
          <span className="login-divider-line" />
        </div>

        {/* 2 & 3. Mode Selector Tabs */}
        <div className="login-tabs">
          <button
            type="button"
            className={`login-tab-btn ${mode === "guest" ? "active" : ""}`}
            onClick={() => setMode("guest")}
          >
            لعب كزائر 👤
          </button>
          <button
            type="button"
            className={`login-tab-btn ${mode === "login" ? "active" : ""}`}
            onClick={() => setMode("login")}
          >
            تسجيل الدخول 🔑
          </button>
          <button
            type="button"
            className={`login-tab-btn ${mode === "signup" ? "active" : ""}`}
            onClick={() => setMode("signup")}
          >
            إنشاء حساب ➕
          </button>
        </div>

        {/* Guest Mode Form */}
        {mode === "guest" && (
          <form onSubmit={handleGuestAuth} className="login-form animate-fade-in">
            <div className="form-group">
              <label htmlFor="guest-name">اسمك في اللعبة (اللقب):</label>
              <input
                id="guest-name"
                type="text"
                className="text-input"
                placeholder="أدخل اسمك أو لقبك"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                maxLength={20}
                required
              />
            </div>
            <Button
              type="submit"
              variant="gold"
              size="lg"
              isLoading={isLoading}
              disabled={isGoogleLoading || isLoading}
              className="w-full"
            >
              دخول مباشر كزائر 🎴
            </Button>
          </form>
        )}

        {/* Email Login/Signup Form */}
        {(mode === "login" || mode === "signup") && (
          <form onSubmit={handleEmailAuth} className="login-form animate-fade-in">
            {mode === "signup" && (
              <div className="form-group">
                <label htmlFor="signup-username">اسم المستخدم:</label>
                <input
                  id="signup-username"
                  type="text"
                  className="text-input"
                  placeholder="مثال: طه_الليبي"
                  value={username}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  maxLength={20}
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label htmlFor="auth-email">البريد الإلكتروني:</label>
              <input
                id="auth-email"
                type="email"
                className="text-input"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="auth-password">كلمة المرور:</label>
              <input
                id="auth-password"
                type="password"
                className="text-input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                required
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isLoading}
              disabled={isGoogleLoading || isLoading}
              className="w-full"
            >
              {mode === "login" ? "تسجيل الدخول ↵" : "إنشاء الحساب ↵"}
            </Button>
          </form>
        )}

        <div className="login-footer">
          <button
            type="button"
            className="back-to-home-link"
            onClick={() => router.push("/")}
          >
            ← العودة للصفحة الرئيسية
          </button>
        </div>
      </div>
    </div>
  );
}

