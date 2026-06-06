// PATH: src/app/layout.js — REPLACE entire file
// This removes the old <Header /> that was in every page
// and wraps with ThemeProvider for dark mode support

import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { Suspense } from "react";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata = {
  title: {
    default: "DevSync — Developer Networking & Collaboration",
    template: "%s | DevSync",
  },
  description: "Connect with developers, showcase projects, find collaborators, and grow your career with AI-powered tools.",
  keywords: ["developer networking", "project collaboration", "tech community", "software engineer jobs", "AI career tools"],
  authors: [{ name: "DevSync Team" }],
  creator: "DevSync",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://devsync.dev"),
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <Suspense fallback={
          <div className="flex items-center justify-center min-h-screen">
            <div className="w-10 h-10 rounded-xl animate-pulse"
              style={{ background: "linear-gradient(135deg, #7c3aed, #06b6d4)" }} />
          </div>
        }>
          <ThemeProvider>
            <AuthProvider>
              {children}
            </AuthProvider>
          </ThemeProvider>
        </Suspense>
      </body>
    </html>
  );
}