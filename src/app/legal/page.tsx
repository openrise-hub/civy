import type * as React from "react";
import type { Metadata } from "next";
import { LegalPageLayout, type LegalSection } from "@/components/legal/LegalPageLayout";
import { getAppUrl, getContactEmail, getLegalEntityName } from "@/lib/edition";

export const metadata: Metadata = {
  title: "Legal Notice - civy.live",
  description: "Operator information, digital service fulfillment details, and official channels for civy.live.",
};

export default function LegalPage(): React.JSX.Element {
  const email = getContactEmail();
  const entity = getLegalEntityName();
  const appUrl = getAppUrl();

  const sections: LegalSection[] = [
    {
      heading: "1. Operator and website",
      paragraphs: [
        `Civy (${appUrl}) is an online resume builder and web publishing platform operated by ${entity}.`,
        `Support and compliance inquiries can be directed to ${email}.`,
      ],
    },
    {
      heading: "2. Service scope and digital fulfillment",
      paragraphs: [
        "Civy delivers 100% automated self-serve SaaS tools for authoring, formatting, sharing, and exporting resumes as web links and ATS-readable PDFs.",
        "Paid subscriptions activate automatically inside your civy.live account immediately after checkout completes. No physical goods, manual consulting services, or job-placement guarantees are sold.",
      ],
    },
    {
      heading: "3. Subscriptions and refunds",
      paragraphs: [
        "Starter workspaces are free to create and export. Paid Pro subscriptions ($4.99 per month, $14.99 per 3 months, or $39.99 per year) unlock higher resume limits, Pro templates, version history, and analytics.",
        "Subscriptions can be canceled in one click from account Settings at any time. Refund requests are covered under our 14-day Refund Policy at /refunds.",
      ],
    },
    {
      heading: "4. Open-source license and brand assets",
      paragraphs: [
        "The open-source Civy software distribution is published at https://github.com/openrise-hub/civy under AGPLv3.",
        "The Civy name, civy.live domain, brand marks, and editorial artwork remain reserved trademarks and copyrighted assets.",
      ],
    },
    {
      heading: "5. Official channels and contact",
      paragraphs: [
        `Website: ${appUrl}`,
        "Source repository: https://github.com/openrise-hub/civy",
        "LinkedIn: https://www.linkedin.com/company/civy-live/",
        `Email: ${email}`,
      ],
    },
  ];

  return (
    <LegalPageLayout
      title="Legal Notice"
      subtitle="Operator details, automated digital fulfillment terms, and official public channels for civy.live."
      lastUpdated="April 2026"
      activePath="/legal"
      sections={sections}
    />
  );
}
