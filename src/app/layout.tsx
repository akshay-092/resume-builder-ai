import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AI Resume Builder - Build Your Resume with Chat",
  description: "Create a professional resume by simply chatting with AI. No signup required, completely free. Powered by NVIDIA Nemotron AI.",
  keywords: ["resume builder", "AI resume", "cv maker", "job application", "career"],
  authors: [{ name: "AI Resume Builder" }],
  openGraph: {
    title: "AI Resume Builder - Build Your Resume with Chat",
    description: "Create a professional resume by simply chatting with AI. No signup required, completely free.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}<Toaster /></body>
    </html>
  );
}