import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { MotionProvider } from "@/components/motion";
import { SessionProvider } from "@/components/session";
import { ToastProvider } from "@/components/toast";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Mobix", template: "%s | Mobix" },
  description: "Browse phones, check stock at each branch and order online.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`} data-scroll-behavior="smooth">
      <body className="flex min-h-full flex-col font-sans">
        <MotionProvider>
          <ToastProvider>
            <SessionProvider>
              <Header />
              <main className="shell flex-1 py-8">{children}</main>
              <Footer />
            </SessionProvider>
          </ToastProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
