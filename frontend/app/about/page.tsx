import type { Metadata } from "next";
import Link from "next/link";
import StaticInfoPage, { InfoSection } from "@/components/StaticInfoPage";

export const metadata: Metadata = {
  title: "About Rosebod",
  description:
    "Learn about Rosebod, a Nigerian marketplace for industrial equipment, properties, quarry opportunities, spare parts, and auctions.",
};

export default function AboutPage() {
  return (
    <StaticInfoPage
      eyebrow="About us"
      title="About Rosebod"
      intro="Rosebod is a Nigerian online marketplace that helps buyers discover assets and connect with sellers across industrial equipment, properties, quarry opportunities, spare parts, and auctions."
    >
      <InfoSection title="Our purpose">
        <p>
          We make it easier for people and businesses to find industrial and
          business assets in one place. Buyers can explore listings, while
          sellers can present their assets to people looking for them.
        </p>
      </InfoSection>

      <InfoSection title="A marketplace for buyers and sellers">
        <p>
          Buyers can browse listings, compare the information provided, and
          contact sellers directly. Rosebod may list its own equipment when
          available, and independent sellers can also create accounts, publish
          listings, and manage their marketplace activity.
        </p>
        <p>
          Rosebod provides a place to discover and connect. Individual listing
          details, availability, and any transaction arrangements should be
          confirmed directly with the seller.
        </p>
      </InfoSection>

      <InfoSection title="Explore the marketplace">
        <p>
          Browse{" "}
          <Link
            href="/services"
            className="font-semibold text-orange-700 hover:underline"
          >
            Rosebod services and marketplace categories
          </Link>{" "}
          or see the latest{" "}
          <Link
            href="/listings"
            className="font-semibold text-orange-700 hover:underline"
          >
            asset listings
          </Link>
          .
        </p>
      </InfoSection>

      <InfoSection title="Make informed decisions">
        <p>
          Listings are provided by users. Before paying or making a commitment,
          confirm the seller&apos;s identity, the asset&apos;s condition and
          ownership, and all transaction, delivery, and inspection
          arrangements directly with the seller.
        </p>
        <p>
          Ready to join?{" "}
          <Link
            href="/register"
            className="font-semibold text-orange-700 hover:underline"
          >
            Create an account
          </Link>{" "}
          or{" "}
          <Link
            href="/contact"
            className="font-semibold text-orange-700 hover:underline"
          >
            contact Rosebod
          </Link>
          .
        </p>
      </InfoSection>
    </StaticInfoPage>
  );
}
