import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fening Cuts | Muški frizer Novi Sad",
  description:
    "Premium muški frizer u Novom Sadu. Zakazite termin online. Dve lokacije: Bulevar kralja Petra I i Bulevar patrijarha Pavla.",
  keywords:
    "frizer, barbershop, muški frizer, Novi Sad, šišanje, brada, fade, fening cuts",
  openGraph: {
    title: "Fening Cuts | Muški frizer Novi Sad",
    description:
      "Premium muški frizer u Novom Sadu. Zakazite termin online.",
    locale: "sr_RS",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Fening Cuts | Muški frizer Novi Sad",
    description:
      "Premium muški frizer u Novom Sadu. Zakazite termin online.",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-32.png", type: "image/png", sizes: "32x32" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180" },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="sr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no"
        />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
