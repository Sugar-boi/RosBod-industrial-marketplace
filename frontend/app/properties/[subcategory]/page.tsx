import type { Metadata } from "next";
import SubcategoryLandingPage from "@/components/SubcategoryLandingPage";
import { getSubcategoryPageData } from "@/lib/category-seo";

type Props = { params: Promise<{ subcategory: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { subcategory } = await params;
  const data = await getSubcategoryPageData("properties", subcategory);
  if (!data) return { title: "Property category not found | Rosebod" };

  const hasListings = data.listings.length > 0;
  const title = `${data.category.name} for Sale in Nigeria | Rosebod`;
  const description = `Explore ${data.category.name.toLowerCase()} in Nigeria. Compare available property listings, prices, locations, and seller-provided details on Rosebod.`;
  const url = `/properties/${subcategory}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: hasListings, follow: true },
    openGraph: { type: "website", title, description, url },
  };
}

export default async function PropertiesSubcategoryPage({ params }: Props) {
  const { subcategory } = await params;
  return (
    <SubcategoryLandingPage
      rootKey="properties"
      subcategorySlug={subcategory}
    />
  );
}
