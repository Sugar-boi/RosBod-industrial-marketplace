import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Industrial Spare Parts in Nigeria",
  description:
    "Find spare parts for excavators, bulldozers, crushers, generators, trucks and other industrial machinery on Rosebod.",
  alternates: {
    canonical: "/spare-parts",
  },
  openGraph: {
    type: "website",
    title: "Industrial Spare Parts in Nigeria | Rosebod",
    description:
      "Find spare parts for excavators, bulldozers, crushers, generators, trucks and other industrial machinery on Rosebod.",
    url: "/spare-parts",
  },
};

export default function SparePartsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
