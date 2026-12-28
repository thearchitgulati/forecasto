import type { Metadata, Viewport } from "next";
import { Outfit, Oswald, Poppins } from "next/font/google";
import { SwRegister } from "@/components/SwRegister";
import "./globals.css";

const outfit = Outfit({ variable: "--font-sans", subsets: ["latin"], weight: ["300", "400", "500", "600", "800", "900"] });
// Poppins is a static font: its outlines draw cleanly with text-stroke, unlike variable fonts.
const poppins = Poppins({ variable: "--font-statement", subsets: ["latin"], weight: ["800"] });
const oswald = Oswald({ variable: "--font-display", subsets: ["latin"], weight: ["400", "500"] });

const title = "Forecasto: weather, turned into decisions";
const description = "Forecasto tells you what to do about the weather: when to leave, what to carry and how to get there.";

export const metadata: Metadata = {
  // The preview picture is src/app/opengraph-image.png; links to it need the full address.
  metadataBase: new URL("https://forecasto-three.vercel.app"),
  title,
  description,
  openGraph: { type: "website", siteName: "Forecasto", url: "/", title, description },
  twitter: { card: "summary_large_image", title, description },
  applicationName: "Forecasto",
  appleWebApp: { capable: true, title: "Forecasto", statusBarStyle: "default" },
  icons: {
    icon: [
      { url: "/icons/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/favicon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#F5F3F0",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${outfit.variable} ${oswald.variable} ${poppins.variable}`}>
      <body>
        {children}
        <SwRegister />
      </body>
    </html>
  );
}
