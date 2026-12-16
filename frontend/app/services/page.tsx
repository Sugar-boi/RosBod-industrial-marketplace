import type { Metadata } from "next";
import Link from "next/link";
import StaticInfoPage, { InfoSection } from "@/components/StaticInfoPage";

export const metadata: Metadata = {
  title: "Services and Marketplace Categories | Rosebod",
  description:
    "Explore equipment, property, quarry, spare-parts, and auction listings on Rosebod.",
};

export default function ServicesPage() {
  return (
    <StaticInfoPage
      eyebrow="What you can find"
      title="Rosebod Services"
      intro="Explore industrial and business assets through Rosebod's marketplace. Rosebod lists its own equipment when available, and independent sellers can publish listings too."
    >
      <InfoSection title="Mining and industrial equipment">
        <p>
          Browse equipment and machinery for industrial, construction, and
          mining-related work. Listings may come from Rosebod or independent
          sellers; check each listing for its source, details, and availability.
        </p>
        <p>
          <Link
            href="/equipment"
            className="font-semibold text-orange-700 hover:underline"
          >
            Browse equipment
          </Link>
        </p>
      </InfoSection>

      <InfoSection title="Quarry and property opportunities">
        <p>
          Browse quarry opportunities, land, and other property listings. We
          can assist with site visits and quarry documentation or reserve
          enquiries on request. The scope and available information depend on
          the specific site; independently confirm documentation and findings
          before making a decision.
        </p>
        <p className="flex flex-wrap gap-x-4 gap-y-2">
          <Link
            href="/quarry"
            className="font-semibold text-orange-700 hover:underline"
          >
            Explore quarry listings
          </Link>
          <Link
            href="/properties"
            className="font-semibold text-orange-700 hover:underline"
          >
            Browse properties
          </Link>
        </p>
      </InfoSection>

      <InfoSection title="Spare parts">
        <p>
          Find spare-parts listings and contact sellers to check compatibility,
          condition, price, and availability.
        </p>
        <p>
          <Link
            href="/spare-parts"
            className="font-semibold text-orange-700 hover:underline"
          >
            Browse spare parts
          </Link>
        </p>
      </InfoSection>

      <InfoSection title="Live auctions">
        <p>
          Visit the auctions area to view available auction listings and review
          the information provided before participating.
        </p>
        <p>
          <Link
            href="/auctions"
            className="font-semibold text-orange-700 hover:underline"
          >
            View auctions
          </Link>
        </p>
      </InfoSection>

      <InfoSection title="Selling on Rosebod">
        <p>
          Independent sellers can create an account to publish and manage asset
          listings. Provide clear and accurate details so interested buyers can
          make informed enquiries.
        </p>
        <p>
          <Link
            href="/create-listing"
            className="font-semibold text-orange-700 hover:underline"
          >
            Create a listing
          </Link>
        </p>
      </InfoSection>

      <InfoSection title="Project support and business connections">
        <p>
          Contact us to enquire about equipment leasing, financing referrals,
          mineral-trading consultancy, or connections with potential buyers.
          These options depend on the project and partner availability; terms
          are confirmed individually and are not guaranteed.
        </p>
        <p>
          <Link
            href="/contact"
            className="font-semibold text-orange-700 hover:underline"
          >
            Ask about project support
          </Link>
        </p>
      </InfoSection>

      <InfoSection title="Need help with an enquiry?">
        <p>
          Contact Rosebod if you have a question about using the marketplace.
          For asset-specific information, contact the seller through the
          relevant listing.
        </p>
        <p>
          <Link
            href="/contact"
            className="font-semibold text-orange-700 hover:underline"
          >
            Contact Rosebod
          </Link>
        </p>
      </InfoSection>
    </StaticInfoPage>
  );
}
