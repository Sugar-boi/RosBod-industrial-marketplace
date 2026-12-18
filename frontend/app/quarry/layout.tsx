import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Quarry and Mining Assets in Nigeria",
  description:
    "Discover quarry sites, mining opportunities and related industrial assets listed across Nigeria on Rosebod.",
  alternates: {
    canonical: "/quarry",
  },
  openGraph: {
    type: "website",
    title: "Quarry and Mining Assets in Nigeria | Rosebod",
    description:
      "Discover quarry sites, mining opportunities and related industrial assets listed across Nigeria on Rosebod.",
    url: "/quarry",
  },
};

export default function QuarryLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
