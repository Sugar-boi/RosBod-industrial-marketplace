import type { Metadata } from "next";
import Link from "next/link";
import StaticInfoPage, { InfoSection } from "@/components/StaticInfoPage";

export const metadata: Metadata = {
  title: "Help Centre",
  description: "Answers to common questions about using Rosebod.",
};

export default function HelpPage() {
  return (
    <StaticInfoPage
      eyebrow="Support"
      title="Help Centre"
      intro="Quick guidance for creating an account, buying, selling, and using auctions on Rosebod."
    >
      <InfoSection title="Creating an account">
        <p>
          Register with an email address you can access and follow the
          verification instructions. Keep your password private. You can also
          use Google sign-in where it is available.
        </p>
        <p>
          <Link
            href="/register"
            className="font-semibold text-orange-700 hover:underline"
          >
            Create an account
          </Link>
          {" · "}
          <Link
            href="/login"
            className="font-semibold text-orange-700 hover:underline"
          >
            Sign in
          </Link>
          {" · "}
          <Link
            href="/forgot-password"
            className="font-semibold text-orange-700 hover:underline"
          >
            Reset your password
          </Link>
        </p>
      </InfoSection>

      <InfoSection title="Buying an asset">
        <p>
          Browse listings by category and read each description carefully.
          Contact the seller using the phone or WhatsApp details shown on the
          listing or seller profile. Confirm condition, ownership documents,
          inspection, payment, and delivery arrangements directly before you
          proceed.
        </p>
        <p>
          <Link
            href="/listings"
            className="font-semibold text-orange-700 hover:underline"
          >
            Browse listings
          </Link>
        </p>
      </InfoSection>

      <InfoSection title="Selling on Rosebod">
        <p>
          Create an account, choose the seller option, and provide accurate,
          complete information about your business and listing. Seller accounts
          or listings may require review before they are approved for
          publication. Keep your contact details up to date so buyers can reach
          you.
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

      <InfoSection title="Auctions">
        <p>
          Read the details and timing shown on each auction before placing a
          bid. Only bid when you understand the auction terms and are prepared
          to follow them. Contact the seller if you need more information about
          the asset.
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

      <InfoSection title="Stay safe">
        <ul className="list-disc space-y-2 pl-5">
          <li>Never share your password or verification code.</li>
          <li>Verify the seller, asset, ownership, and payment details.</li>
          <li>
            Arrange an inspection where appropriate before committing to a
            purchase.
          </li>
          <li>
            If you need platform assistance, see the{" "}
            <Link
              href="/contact"
              className="font-semibold text-orange-700 hover:underline"
            >
              Contact page
            </Link>
            .
          </li>
        </ul>
      </InfoSection>
    </StaticInfoPage>
  );
}
