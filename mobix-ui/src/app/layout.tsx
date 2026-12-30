import type { Metadata } from "next";
import { Inter, Noto_Sans_Bengali } from "next/font/google";
import { CatalogProvider } from "@/components/catalogMenu";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { MotionProvider } from "@/components/motion";
import { SessionProvider } from "@/components/session";
import { SiteMain } from "@/components/siteMain";
import { ToastProvider } from "@/components/toast";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
// Inter has no ৳ sign. Browsers fetch this only for Bengali characters.
const bengali = Noto_Sans_Bengali({ variable: "--font-bengali", subsets: ["bengali"], preload: false });

export const metadata: Metadata = {
  title: { default: "Mobix", template: "%s | Mobix" },
  description: "Shop phones, laptops, watches, audio and accessories. Check stock at each Mobix branch and order online.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${bengali.variable} h-full antialiased`} data-scroll-behavior="smooth">
      <body className="flex min-h-full flex-col font-sans">
        <MotionProvider>
          <ToastProvider>
            <SessionProvider>
              <CatalogProvider>
                <Header />
                <SiteMain>{children}</SiteMain>
                <Footer />
              </CatalogProvider>
            </SessionProvider>
          </ToastProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
