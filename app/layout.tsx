import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { XpToastProvider } from "@/components/ui/XpToastProvider";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SkemaKita — Platform Belajar Siswa SMA",
  description:
    "Platform belajar siswa SMA untuk persiapan UTBK, latihan soal, AI Tutor 24/7, dan manajemen belajar.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${plusJakartaSans.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background text-body font-sans">
        <XpToastProvider>{children}</XpToastProvider>
      </body>
    </html>
  );
}
