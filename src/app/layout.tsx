import type { Metadata } from "next";
import localFont from "next/font/local";
import "@/lib/fontawesome";
import "./globals.css";

const satoshi = localFont({
  src: [
    {
      path: "../fonts/satoshi/Satoshi-Variable.woff2",
      weight: "300 900",
      style: "normal",
    },
  ],
  variable: "--font-satoshi",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Virelo Seguros — Motor de cotações",
  description: "Cotação de proteção veicular da Virelo Seguros.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${satoshi.variable} h-full antialiased`}>
      <body className={`${satoshi.className} min-h-full flex flex-col`}>{children}</body>
    </html>
  );
}
