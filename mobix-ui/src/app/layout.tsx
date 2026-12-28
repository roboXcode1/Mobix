import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { Header } from "@/components/header";
import { SessionProvider } from "@/components/session";
import { ToastProvider } from "@/components/toast";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Mobix", template: "%s | Mobix" },
  description: "Browse phones, check stock at each branch and order online.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <ToastProvider>
          <SessionProvider>
            <Header />
            <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>
            <footer className="border-t border-line px-4 py-6 text-center text-sm text-muted">Mobix mobile showroom</footer>
          </SessionProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
