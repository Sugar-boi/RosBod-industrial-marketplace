import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Industrial Property for Sale in Nigeria",
  description:
    "Explore industrial land, warehouses, factories and other commercial properties listed across Nigeria on Rosebod.",
  alternates: {
    canonical: "/properties",
  },
  openGraph: {
    type: "website",
    title: "Industrial Property for Sale in Nigeria | Rosebod",
    description:
      "Explore industrial land, warehouses, factories and other commercial properties listed across Nigeria on Rosebod.",
    url: "/properties",
  },
};

export default function PropertiesLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
