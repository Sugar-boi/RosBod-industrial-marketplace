import Link from "next/link";
import { notFound } from "next/navigation";
import ListingCard from "@/components/ListingCard";
import {
  categoryPagePath,
  getSubcategoryPageData,
  type CategoryRootKey,
} from "@/lib/category-seo";

export default async function SubcategoryLandingPage({
  rootKey,
  subcategorySlug,
}: {
  rootKey: CategoryRootKey;
  subcategorySlug: string;
}) {
  const data = await getSubcategoryPageData(rootKey, subcategorySlug);
  if (!data) notFound();

  const { root, category, subcategories, listings } = data;
  const name = category.name.toLowerCase();

  return (
    <main className="min-h-screen bg-[#f7f7f5]">
      <section className="bg-[#24272b] px-5 py-14 text-white sm:px-8 lg:px-12">
        <div className="mx-auto max-w-[1440px]">
          <nav aria-label="Breadcrumb" className="text-sm text-gray-300">
            <Link href={root.path} className="hover:text-white">
              {root.name}
            </Link>
            <span className="px-2" aria-hidden="true">/</span>
            <span>{category.name}</span>
          </nav>
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-[#ff9900]">
            Rosebod Marketplace
          </p>
          <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
            {category.name} for Sale in Nigeria
          </h1>
          <p className="mt-3 max-w-3xl text-sm text-gray-300 sm:text-base">
            Browse {name} listings across Nigeria on Rosebod. Compare available
            listings, prices, locations, and seller-provided details.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-5 py-10 sm:px-8 lg:px-12">
        <nav aria-label={`${root.name} subcategories`} className="mb-8 flex flex-wrap gap-2">
          {subcategories.map((subcategory) => {
            const isCurrent = subcategory.id === category.id;
            return (
              <Link
                key={subcategory.id}
                href={categoryPagePath(root.name, subcategory.name)}
                aria-current={isCurrent ? "page" : undefined}
                className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                  isCurrent
                    ? "bg-[#ff9900] text-[#24272b]"
                    : "border border-gray-200 bg-white text-gray-700 hover:border-orange-200"
                }`}
              >
                {subcategory.name}
              </Link>
            );
          })}
        </nav>

        <p className="mb-5 text-sm text-gray-500">
          <span className="font-bold text-[#24272b]">{listings.length}</span>{" "}
          available listing{listings.length === 1 ? "" : "s"}
        </p>

        {listings.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {listings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center">
            <h2 className="text-xl font-bold text-[#24272b]">
              No {name} listings are available right now
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Check back as sellers add approved {name} listings, or browse all{" "}
              {root.name.toLowerCase()}.
            </p>
            <Link
              href={root.path}
              className="mt-6 inline-flex rounded-xl bg-[#ff9900] px-5 py-3 text-sm font-extrabold text-[#24272b]"
            >
              Browse {root.name}
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
