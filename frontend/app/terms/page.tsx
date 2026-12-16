import type { Metadata } from "next";
import Link from "next/link";
import StaticInfoPage, { InfoSection } from "@/components/StaticInfoPage";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "The terms for using the Rosebod marketplace.",
};

export default function TermsPage() {
  return (
    <StaticInfoPage
      eyebrow="Legal"
      title="Terms of Use"
      intro="These terms explain the basic rules for using Rosebod. By accessing the marketplace, you agree to follow them."
      lastUpdated="December 14, 2026"
    >
      <InfoSection title="1. About Rosebod">
        <p>
          In these terms, Rosebod means the Rosebod Industrial Marketplace
          service. Rosebod provides online tools for users to publish and
          discover industrial asset listings and auctions. Unless a specific
          feature says otherwise, Rosebod is a marketplace platform and is not
          the buyer or seller in a transaction.
        </p>
      </InfoSection>

      <InfoSection title="2. Accounts and eligibility">
        <p>
          You must provide accurate account information, keep your sign-in
          credentials secure, and promptly update information that changes. You
          are responsible for activity carried out through your account. Notify
          Rosebod if you believe someone has accessed it without permission.
        </p>
        <p>
          Do not create accounts or use the service in a way that violates
          applicable law or another person&apos;s rights.
        </p>
      </InfoSection>

      <InfoSection title="3. Listings and user content">
        <p>
          Sellers are responsible for ensuring that their listings, photos,
          descriptions, prices, contact details, and claims are accurate,
          current, lawful, and not misleading. Sellers must have the authority
          to offer the listed asset.
        </p>
        <p>
          You retain ownership of content you submit. You give Rosebod
          permission to host, display, and use that content as needed to operate
          and promote the marketplace. Do not upload content that is unlawful,
          deceptive, infringing, abusive, or unrelated to the service.
        </p>
        <p>
          Rosebod may review, restrict, or remove content or accounts that
          violate these terms or create a safety, legal, or operational risk.
        </p>
      </InfoSection>

      <InfoSection title="4. Buyers and transactions">
        <p>
          Buyers should independently verify the seller, asset condition,
          ownership, documentation, price, inspection arrangements, payment,
          delivery, and any other transaction terms before committing.
        </p>
        <p>
          Unless Rosebod explicitly provides a particular transaction feature,
          buyers and sellers arrange and complete transactions directly with
          each other. Rosebod does not take ownership of listed assets and does
          not promise that a listing, seller, buyer, or transaction is genuine,
          available, or suitable.
        </p>
      </InfoSection>

      <InfoSection title="5. Auctions">
        <p>
          Auction participation is subject to the details and rules displayed
          for that auction. Review the asset information, auction schedule, and
          applicable terms before bidding. Do not place a bid unless you
          understand the displayed rules and are prepared to follow them.
        </p>
      </InfoSection>

      <InfoSection title="6. Acceptable use">
        <p>
          Do not use Rosebod to commit fraud, impersonate another person,
          interfere with the service, bypass access controls, harass others,
          distribute malicious software, or publish unlawful or misleading
          material. Do not misuse another user&apos;s contact or account
          information.
        </p>
      </InfoSection>

      <InfoSection title="7. Availability and liability">
        <p>
          Rosebod is provided on an as-available basis. We work to keep the
          service useful and reliable, but do not guarantee uninterrupted access
          or that every listing or user can be verified. Nothing in these terms
          limits rights or responsibilities that cannot legally be excluded.
        </p>
        <p>
          To the extent allowed by applicable law, Rosebod is not responsible
          for losses arising from user-provided content, a buyer-seller
          transaction, inaccurate listings, or temporary service interruptions.
          Users remain responsible for their own decisions and agreements.
        </p>
      </InfoSection>

      <InfoSection title="8. Changes and contact">
        <p>
          We may update these terms as the service changes. The current version
          will be posted on this page with its latest update date. Continued use
          after an update means you accept the revised terms, subject to
          applicable law.
        </p>
        <p>
          Rosebod has not published a dedicated support email or phone number
          yet. See the{" "}
          <Link
            href="/contact"
            className="font-semibold text-orange-700 hover:underline"
          >
            Contact page
          </Link>{" "}
          for currently available support options.
        </p>
      </InfoSection>
    </StaticInfoPage>
  );
}
