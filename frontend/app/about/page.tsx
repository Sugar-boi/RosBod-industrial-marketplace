import type { Metadata } from "next";
import Link from "next/link";
import StaticInfoPage, { InfoSection } from "@/components/StaticInfoPage";

export const metadata: Metadata = {
  title: "About Rosebod",
  description:
    "Learn about Rosebod, Nigeria's marketplace for industrial equipment and assets.",
};

export default function AboutPage() {
  return (
    <StaticInfoPage
      eyebrow="About us"
      title="About Rosebod"
      intro="Rosebod is a Nigerian marketplace built to help people and businesses discover and trade industrial and personal assets."
    >
      <InfoSection title="What you can find">
        <p>
          Explore heavy equipment, properties, quarry opportunities, spare
          parts, and listings available through live auctions.
        </p>
      </InfoSection>

      <InfoSection title="Built for buyers and sellers">
        <p>
          Buyers can browse listings, compare details, and connect with sellers.
          Sellers can create a profile, publish listings, and manage their
          marketplace activity.
        </p>
      </InfoSection>

      <InfoSection title="A marketplace, not a substitute for due diligence">
        <p>
          Listings are provided by users. Before paying or making a commitment,
          buyers should confirm the seller&apos;s identity, the asset&apos;s
          condition and ownership, and all transaction, delivery, and inspection
          arrangements directly with the seller.
        </p>
      </InfoSection>

      <InfoSection title="Get started">
        <p>
          <Link
            href="/listings"
            className="font-semibold text-orange-700 hover:underline"
          >
            Browse current listings
          </Link>{" "}
          or{" "}
          <Link
            href="/register"
            className="font-semibold text-orange-700 hover:underline"
          >
            create an account
          </Link>{" "}
          to join the marketplace.
        </p>
      </InfoSection>
    </StaticInfoPage>
  );
}
