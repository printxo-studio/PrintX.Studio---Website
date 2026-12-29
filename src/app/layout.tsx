import type { Metadata, Viewport } from "next";
import { Urbanist } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PwaRegister from "@/components/layout/PwaRegister";
import { AuthProvider } from "@/lib/auth-context";
import { ThemeProvider } from "@/lib/theme-context";
import AuthModal from "@/components/auth/AuthModal";

const urbanist = Urbanist({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#F5F5F5",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: {
    template: "%s | PrintX Studio",
    default: "PrintX Studio | Precision 3D Printing & Custom Additive Manufacturing",
  },
  description:
    "Bespoke 3D printed creations, rapid on-demand prototyping, and precision additive engineering. Upload STL/OBJ/3MF files for instant quote and express delivery across India.",
  keywords: [
    "3D printing India",
    "custom 3D print",
    "STL upload",
    "PETG",
    "PLA+",
    "resin miniatures",
    "rapid prototyping",
    "mechanical parts",
  ],
  authors: [{ name: "PrintX Studio" }],
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "PrintX Studio | Precision 3D Printing",
    description:
      "Precision 3D printed products and custom additive manufacturing. Upload your CAD models today.",
    url: "https://printx.studio",
    siteName: "PrintX Studio",
    locale: "en_IN",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [
      { url: "/logo-icon.png?v=3", type: "image/png" },
      { url: "/favicon.ico?v=3" },
    ],
    shortcut: "/logo-icon.png?v=3",
    apple: "/logo-icon.png?v=3",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" type="image/png" href="/logo-icon.png?v=3" />
        <link rel="shortcut icon" href="/logo-icon.png?v=3" />
        <link rel="apple-touch-icon" href="/logo-icon.png?v=3" />
      </head>
      <body
        className={`${urbanist.className} bg-[var(--bg-canvas)] text-[var(--ink)] min-h-screen flex flex-col antialiased selection:bg-[var(--accent)] selection:text-white`}
      >
        <ThemeProvider>
          <AuthProvider>
            <PwaRegister />
            <Navbar />
            <main className="flex-1 lg:pl-[96px] safe-bottom-pad lg:pb-10">
              {children}
            </main>
            <Footer />
            <AuthModal />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
