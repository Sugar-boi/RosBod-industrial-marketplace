import type { MetadataRoute } from "next";
import API_BASE_URL from "@/lib/api-config";

const siteUrl = "https://www.rosebod.com";

const publicPages = [
  "/",
  "/equipment",
  "/properties",
  "/quarry",
  "/spare-parts",
  "/auctions",
  "/listings",
  "/services",
  "/about",
  "/contact",
  "/help",
  "/privacy",
  "/terms",
];

type PublicListing = {
  id: number;
};

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const response = await fetch(`${API_BASE_URL}/api/listings/sitemap`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      `Could not load public listings for sitemap: ${response.status}`
    );
  }

  const listings: PublicListing[] = await response.json();

  return [
    ...publicPages.map((path) => ({ url: `${siteUrl}${path}` })),
    ...listings.map((listing) => ({
      url: `${siteUrl}/listings/${listing.id}`,
    })),
  ];
}
