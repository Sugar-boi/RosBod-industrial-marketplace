import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Heavy Equipment for Sale in Nigeria",
  description:
    "Browse excavators, bulldozers, loaders, trucks and other heavy equipment listed by sellers across Nigeria on Rosebod.",
  alternates: {
    canonical: "/equipment",
  },
  openGraph: {
    type: "website",
    title: "Heavy Equipment for Sale in Nigeria | Rosebod",
    description:
      "Browse excavators, bulldozers, loaders, trucks and other heavy equipment listed by sellers across Nigeria on Rosebod.",
    url: "/equipment",
  },
};

export default function EquipmentLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
