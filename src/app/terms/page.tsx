import type * as React from "react";
import type { Metadata } from "next";
import { LegalPageLayout, type LegalSection } from "@/components/legal/LegalPageLayout";
import { getContactEmail, getLegalEntityName } from "@/lib/edition";

export const metadata: Metadata = {
  title: "Terms of Service - civy.live",
  description: "Terms governing the use of Civy Cloud and its open-source distribution.",
};

export default function TermsPage(): React.JSX.Element {
  const email = getContactEmail();
  const entity = getLegalEntityName();

  const sections: LegalSection[] = [
    {
      heading: "1. Service overview",
      paragraphs: [
        `These terms govern your use of the hosted Civy web application operated by ${entity}. By creating an account or using the hosted service, you agree to these terms.`,
        "The open-source Civy codebase is licensed separately under the GNU Affero General Public License v3.0 (AGPLv3). The Civy name, civy.live domain, logos, and bespoke brand artwork remain reserved trademarks and copyrighted brand assets.",
      ],
    },
    {
      heading: "2. Your content and ownership",
      paragraphs: [
        "You retain full ownership of the resumes, text, and files you create or upload in Civy. You grant us only the limited right to store, render, export, and (when you enable a public link) display your content to deliver the service.",
        "You are responsible for ensuring the accuracy of your resume content and for reviewing any AI-assisted suggestions before publishing or submitting a resume.",
      ],
    },
    {
      heading: "3. Acceptable use",
      paragraphs: [
        "You agree not to abuse public endpoints, attempt to bypass authentication or usage limits, scrape other users' private data, upload malicious files, or publish unlawful or infringing content on public share links.",
        "We may suspend or terminate accounts that violate these rules or threaten service stability.",
      ],
    },
    {
      heading: "4. Paid plans and renewals",
      paragraphs: [
        "Paid Civy Cloud plans unlock higher workspace limits and cloud features. Subscriptions renew automatically according to the billing interval you choose unless canceled before the next renewal date.",
        "You may cancel your subscription at any time from Settings. Access remains active until the end of your current paid billing period.",
      ],
    },
    {
      heading: "5. Availability and liability",
      paragraphs: [
        "We work to keep Civy reliable and available, but the service is provided on an \"as is\" and \"as available\" basis without warranties of uninterrupted operation. To the maximum extent permitted by law, our liability is limited to the fees you paid for the service in the 12 months preceding a claim.",
      ],
    },
    {
      heading: "6. Contact",
      paragraphs: [
        `Questions about these terms or commercial licensing can be sent to ${email}.`,
      ],
    },
  ];

  return (
    <LegalPageLayout
      title="Terms of Service"
      subtitle="The rules for using Civy Cloud, owning your content, and understanding how open-source licensing applies."
      lastUpdated="April 2026"
      activePath="/terms"
      sections={sections}
    />
  );
}
