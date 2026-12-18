import type { Metadata, Viewport } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import InstallPrompt from "@/components/InstallPrompt";
import { SerwistProvider } from "@serwist/next/react";


export const metadata: Metadata = {
    metadataBase: new URL("https://www.rosebod.com"),
    applicationName: "Rosebod",
    title: {
        default: "Rosebod Industrial Marketplace",
        template: "%s | Rosebod",
    },
    description:
        "Buy and sell industrial equipment, property, quarry assets and spare parts in Nigeria.",
    openGraph: {
        type: "website",
        locale: "en_NG",
        siteName: "Rosebod",
        title: "Rosebod Industrial Marketplace",
        description:
            "Buy and sell industrial equipment, property, quarry assets and spare parts in Nigeria.",
        url: "https://www.rosebod.com",
    },
    twitter: {
        card: "summary",
        title: "Rosebod Industrial Marketplace",
        description:
            "Buy and sell industrial equipment, property, quarry assets and spare parts in Nigeria.",
    },
    appleWebApp: {
        capable: true,
        title: "Rosebod",
        statusBarStyle: "black-translucent",
    },
    icons: {
        icon: [
            { url: "/icons/rosebod-favicon.ico", sizes: "16x16 32x32 48x48", type: "image/x-icon" },
            { url: "/icons/rosebod-icon-192.png", sizes: "192x192", type: "image/png" },
            { url: "/icons/rosebod-icon-512.png", sizes: "512x512", type: "image/png" },
        ],
        apple: [{ url: "/icons/rosebod-icon-192.png" }],
    },
};

export const viewport: Viewport = {
    themeColor: "#ff9900",
    width: "device-width",
    initialScale: 1,
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en">
            <body className="min-h-screen flex flex-col">
                <SerwistProvider
                    swUrl="/sw.js"
                    disable={process.env.NODE_ENV === "development"}
                >
                    <Navbar />
                    <main className="flex-1">{children}</main>
                    <Footer />
                    <InstallPrompt />
                </SerwistProvider>
            </body>
        </html>
    );
}