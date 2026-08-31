import type { Metadata, Viewport } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "../contexts/AuthContext";
import { ToastProvider } from "../contexts/ToastContext";
import { SocketProvider } from "../contexts/SocketContext";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-cairo",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export const metadata: Metadata = {
  title: "الشكبة | لعبة الورق الليبية التقليدية",
  description: "العب لعبة الشكبة الليبية أونلاين في الوقت الفعلي مع أصدقائك بنظام 4 لاعبين وفريقين وقوانين الشكبة الأصلية.",
  keywords: ["الشكبة", "شكبة", "لعبة ليبية", "ورق لعب", "شعبة", "سكوبا", "shkeba", "libyan card game"],
  authors: [{ name: "Shkeba Team" }],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" className={cairo.variable}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>
        <AuthProvider>
          <ToastProvider>
            <SocketProvider>{children}</SocketProvider>
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
