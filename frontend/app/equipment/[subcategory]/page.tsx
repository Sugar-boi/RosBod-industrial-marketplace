import type { Metadata } from "next";
import SubcategoryLandingPage from "@/components/SubcategoryLandingPage";
import { getSubcategoryPageData } from "@/lib/category-seo";

type Props = { params: Promise<{ subcategory: string }> };

async function getMetadata(params: Props["params"]): Promise<Metadata> {
  const { subcategory } = await params;
  const data = await getSubcategoryPageData("equipment", subcategory);
  if (!data) return { title: "Equipment category not found | Rosebod" };

  const hasListings = data.listings.length > 0;
  const title = `${data.category.name} for Sale in Nigeria | Rosebod`;
  const description = `Browse ${data.category.name.toLowerCase()} for sale in Nigeria. Compare available listings, prices, locations, and seller-provided details on Rosebod.`;
  const url = `/equipment/${subcategory}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: hasListings, follow: true },
    openGraph: { type: "website", title, description, url },
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return getMetadata(params);
}

export default async function EquipmentSubcategoryPage({ params }: Props) {
  const { subcategory } = await params;
  return (
    <SubcategoryLandingPage
      rootKey="equipment"
      subcategorySlug={subcategory}
    />
  );
}
