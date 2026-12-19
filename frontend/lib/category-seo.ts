import API_BASE_URL from "@/lib/api-config";

export const CATEGORY_ROOTS = {
  equipment: { name: "Equipment", path: "/equipment" },
  properties: { name: "Properties", path: "/properties" },
  quarry: { name: "Quarry", path: "/quarry" },
  "spare-parts": { name: "Spare Parts", path: "/spare-parts" },
} as const;

export type CategoryRootKey = keyof typeof CATEGORY_ROOTS;

export type PublicCategory = {
  id: number;
  name: string;
  parentId: number | null;
};

export type PublicListing = {
  id: number;
  title: string;
  description: string;
  price: number | string;
  categoryId: number;
  isSold: boolean;
  images?: { imageUrl: string }[];
  [key: string]: unknown;
};

export const slugifyCategoryName = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const categoryRootPath = (parentName: string) => {
  const root = Object.values(CATEGORY_ROOTS).find(
    (item) => item.name.toLowerCase() === parentName.toLowerCase()
  );
  return root?.path ?? "/listings";
};

export const categoryPagePath = (parentName: string, categoryName: string) =>
  `${categoryRootPath(parentName)}/${slugifyCategoryName(categoryName)}`;

export async function fetchPublicCategories(): Promise<PublicCategory[]> {
  const response = await fetch(`${API_BASE_URL}/api/categories`, {
    next: { revalidate: 300 },
  });
  if (!response.ok) {
    throw new Error(`Could not load categories: ${response.status}`);
  }

  const data = await response.json();
  const categories = Array.isArray(data) ? data : data?.categories;
  if (!Array.isArray(categories)) {
    throw new Error("Categories API returned an invalid response");
  }
  return categories;
}

export async function fetchPublicListings(
  categoryId?: number
): Promise<PublicListing[]> {
  const url = new URL(`${API_BASE_URL}/api/listings`);
  if (categoryId !== undefined) {
    url.searchParams.set("categoryId", String(categoryId));
  }

  const response = await fetch(url, { next: { revalidate: 300 } });
  if (!response.ok) {
    throw new Error(`Could not load listings: ${response.status}`);
  }

  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error("Listings API returned an invalid response");
  }
  return data;
}

export async function getSubcategoryPageData(
  rootKey: CategoryRootKey,
  subcategorySlug: string
) {
  const rootConfig = CATEGORY_ROOTS[rootKey];
  const categories = await fetchPublicCategories();
  const parent = categories.find(
    (category) =>
      category.parentId == null &&
      category.name.toLowerCase() === rootConfig.name.toLowerCase()
  );
  if (!parent) return null;

  const subcategories = categories.filter(
    (category) => category.parentId === parent.id
  );
  const category = subcategories.find(
    (item) => slugifyCategoryName(item.name) === subcategorySlug
  );
  if (!category) return null;

  const listings = await fetchPublicListings(category.id);
  return {
    root: rootConfig,
    category,
    subcategories,
    listings: listings.filter(
      (listing) => listing.categoryId === category.id && !listing.isSold
    ),
  };
}
