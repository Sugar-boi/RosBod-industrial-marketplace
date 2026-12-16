import type { Metadata } from "next";
import Link from "next/link";
import StaticInfoPage, { InfoSection } from "@/components/StaticInfoPage";

export const metadata: Metadata = {
  title: "Contact Rosebod",
  description: "Find the right way to get help with Rosebod.",
};

export default function ContactPage() {
  return (
    <StaticInfoPage
      eyebrow="Support"
      title="Contact Us"
      intro="Choose the option that best matches what you need help with."
    >
      <InfoSection title="Question about a listing or seller?">
        <p>
          Open the listing or seller profile and use the phone or WhatsApp
          contact options shown there, if the seller has provided them. Confirm
          important details directly with the seller before making a payment or
          other commitment.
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

      <InfoSection title="Need help with your account?">
        <p>
          For sign-in problems, you can{" "}
          <Link
            href="/forgot-password"
            className="font-semibold text-orange-700 hover:underline"
          >
            reset your password
          </Link>
          . For other common questions, visit the{" "}
          <Link
            href="/help"
            className="font-semibold text-orange-700 hover:underline"
          >
            Help Centre
          </Link>
          .
        </p>
      </InfoSection>

      <InfoSection title="Chat with Rosebod on WhatsApp">
        <p>
          Contact us on either number for platform questions and general
          enquiries. Never share your password or email verification code with
          anyone.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <a
            href="https://wa.me/2348065714838"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-lg bg-green-700 px-5 py-3 font-semibold text-white hover:bg-green-800"
          >
            WhatsApp +234 806 571 4838
          </a>
          <a
            href="https://wa.me/2348161899187"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-lg bg-green-700 px-5 py-3 font-semibold text-white hover:bg-green-800"
          >
            WhatsApp +234 816 189 9187
          </a>
        </div>
      </InfoSection>
    </StaticInfoPage>
  );
}
