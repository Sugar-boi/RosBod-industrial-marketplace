import type { Metadata } from "next";
import SubcategoryLandingPage from "@/components/SubcategoryLandingPage";
import { getSubcategoryPageData } from "@/lib/category-seo";

type Props = { params: Promise<{ subcategory: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { subcategory } = await params;
  const data = await getSubcategoryPageData("quarry", subcategory);
  if (!data) return { title: "Quarry category not found | Rosebod" };

  const hasListings = data.listings.length > 0;
  const title = `${data.category.name} in Nigeria | Rosebod`;
  const description = `Explore ${data.category.name.toLowerCase()} listings in Nigeria. Compare available sites, prices, locations, and seller-provided details on Rosebod.`;
  const url = `/quarry/${subcategory}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: hasListings, follow: true },
    openGraph: { type: "website", title, description, url },
  };
}

export default async function QuarrySubcategoryPage({ params }: Props) {
  const { subcategory } = await params;
  return (
    <SubcategoryLandingPage rootKey="quarry" subcategorySlug={subcategory} />
  );
}
