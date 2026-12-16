import type { Metadata } from "next";
import Link from "next/link";
import StaticInfoPage, { InfoSection } from "@/components/StaticInfoPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Rosebod handles information when you use the marketplace.",
};

export default function PrivacyPage() {
  return (
    <StaticInfoPage
      eyebrow="Legal"
      title="Privacy Policy"
      intro="This policy describes the information Rosebod uses to operate the marketplace and the choices available to you."
      lastUpdated="December 14, 2026"
    >
      <InfoSection title="1. Information we collect">
        <p>Depending on how you use Rosebod, information may include:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Account information such as your name, email address, account role,
            and password credentials.
          </li>
          <li>
            Optional profile and seller details such as phone number, WhatsApp
            number, company name, location, biography, and avatar.
          </li>
          <li>
            Marketplace content you submit, including listing details, images,
            auction activity, reviews, and other information you choose to
            submit through the service.
          </li>
          <li>
            Basic technical and service information needed to secure, maintain,
            and operate the site.
          </li>
        </ul>
      </InfoSection>

      <InfoSection title="2. How we use information">
        <p>We use information to:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Create and manage accounts and authenticate sign-ins.</li>
          <li>Operate listings, seller profiles, auctions, and reviews.</li>
          <li>
            Send account verification, password reset, and other essential
            service emails.
          </li>
          <li>Protect the marketplace, investigate abuse, and meet legal duties.</li>
          <li>Maintain and improve the reliability of the service.</li>
        </ul>
      </InfoSection>

      <InfoSection title="3. Information visible to other users">
        <p>
          Information you include in a public seller profile or listing may be
          visible to visitors. Seller contact details, such as a phone number
          or WhatsApp number, may be displayed so interested buyers can contact
          the seller. Do not publish information you do not want to make
          available to others.
        </p>
      </InfoSection>

      <InfoSection title="4. Service providers and sharing">
        <p>
          We use service providers to help operate Rosebod, including Supabase
          for authentication and database services, Google when you choose
          Google sign-in, Cloudinary for images, Resend for email delivery, and
          hosting providers for the website and API. These providers process
          information as needed to provide their services.
        </p>
        <p>
          We do not sell personal information. We may disclose information when
          required by law, to protect users or the service, or as part of a
          business transfer, subject to applicable law.
        </p>
      </InfoSection>

      <InfoSection title="5. Sign-in and browser storage">
        <p>
          Rosebod supports email and password accounts and Google sign-in.
          Passwords are handled as credentials and are not displayed
          in your profile. The website stores session information in your
          browser&apos;s local storage to keep you signed in. If you use the
          installable app, a service worker may store website resources on your
          device for app and offline functionality.
        </p>
        <p>
          You can sign out and clear site data through your browser settings.
          Clearing stored data may sign you out or remove cached resources.
        </p>
      </InfoSection>

      <InfoSection title="6. Retention and security">
        <p>
          We keep information for as long as needed to operate your account,
          provide the service, resolve disputes, enforce our terms, and meet
          legal obligations. We use reasonable safeguards, but no online
          service can guarantee absolute security.
        </p>
      </InfoSection>

      <InfoSection title="7. Your choices">
        <p>
          Keep your profile information accurate and avoid placing sensitive
          details in public listings.           You can manage browser storage through
          your device or browser settings. Rosebod has not yet published a
          dedicated contact channel for privacy requests. Check our{" "}
          <Link
            href="/contact"
            className="font-semibold text-orange-700 hover:underline"
          >
            Contact page
          </Link>{" "}
          for updates, and do not send private account information to sellers.
        </p>
      </InfoSection>

      <InfoSection title="8. Children and policy updates">
        <p>
          Rosebod is intended for people using the marketplace for legitimate
          commercial or personal activity, not for children. We may update
          this policy as the service or applicable requirements change. The
          latest update date will be shown at the top of this page.
        </p>
      </InfoSection>

      <InfoSection title="9. Privacy questions">
        <p>
          Rosebod has not published a dedicated support email or phone number
          yet. Check the{" "}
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
