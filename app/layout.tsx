import "./globals.css";
import type { Metadata, Viewport } from "next";

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#09090b" };

const ICON = "data:image/svg+xml," + encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='#060606'/><text x='32' y='46' font-family='Impact,Arial Narrow,Arial,sans-serif' font-weight='700' font-size='38' text-anchor='middle' fill='#E65F2B'>J</text></svg>"
);

export const metadata: Metadata = {
  title: "JARVIS · Dashboard personal",
  description: "Todo lo que Jarvis sabe de vos, de un vistazo.",
  icons: { icon: ICON, apple: ICON },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}
