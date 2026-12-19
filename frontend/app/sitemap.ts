import type { MetadataRoute } from "next";
import API_BASE_URL from "@/lib/api-config";
import {
  CATEGORY_ROOTS,
  categoryPagePath,
  type PublicCategory,
} from "@/lib/category-seo";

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
  categoryId: number;
};

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [listingsResponse, categoriesResponse] = await Promise.all([
    fetch(`${API_BASE_URL}/api/listings/sitemap`, { cache: "no-store" }),
    fetch(`${API_BASE_URL}/api/categories`, { cache: "no-store" }),
  ]);

  if (!listingsResponse.ok) {
    throw new Error(
      `Could not load public listings for sitemap: ${listingsResponse.status}`
    );
  }
  if (!categoriesResponse.ok) {
    throw new Error(
      `Could not load categories for sitemap: ${categoriesResponse.status}`
    );
  }

  const [listings, categories]: [PublicListing[], PublicCategory[]] =
    await Promise.all([listingsResponse.json(), categoriesResponse.json()]);
  const activeCategoryIds = new Set(listings.map((listing) => listing.categoryId));
  const rootNames = new Set(
    Object.values(CATEGORY_ROOTS).map((root) => root.name.toLowerCase())
  );
  const rootIds = new Set(
    categories
      .filter(
        (category) =>
          category.parentId == null &&
          rootNames.has(category.name.toLowerCase())
      )
      .map((category) => category.id)
  );
  const categoryPaths = categories
    .filter(
      (category) =>
        category.parentId != null &&
        activeCategoryIds.has(category.id) &&
        rootIds.has(category.parentId)
    )
    .map((category) => {
      const parent = categories.find((item) => item.id === category.parentId);
      return parent ? categoryPagePath(parent.name, category.name) : null;
    })
    .filter((path): path is string => path !== null);

  return [
    ...publicPages.map((path) => ({ url: `${siteUrl}${path}` })),
    ...categoryPaths.map((path) => ({ url: `${siteUrl}${path}` })),
    ...listings.map((listing) => ({
      url: `${siteUrl}/listings/${listing.id}`,
    })),
  ];
}
