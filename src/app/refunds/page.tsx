import type * as React from "react";
import type { Metadata } from "next";
import { LegalPageLayout, type LegalSection } from "@/components/legal/LegalPageLayout";
import { getContactEmail, getLegalEntityName } from "@/lib/edition";

export const metadata: Metadata = {
  title: "Refund Policy - civy.live",
  description: "Cancellation and refund terms for Civy Cloud subscriptions.",
};

export default function RefundsPage(): React.JSX.Element {
  const email = getContactEmail();
  const entity = getLegalEntityName();

  const sections: LegalSection[] = [
    {
      heading: "1. 14-day refund window",
      paragraphs: [
        `If you are not satisfied with your paid ${entity} subscription, you may request a full refund within 14 days of your initial subscription purchase, no questions asked.`,
      ],
    },
    {
      heading: "2. Canceling renewals",
      paragraphs: [
        "You can cancel your subscription at any time from Dashboard -> Settings -> Subscription. Canceling stops future renewals immediately, and your Pro features remain active through the end of the billing period you already paid for.",
      ],
    },
    {
      heading: "3. Renewal charges and billing errors",
      paragraphs: [
        "Recurring renewal charges are generally non-refundable once a new billing period begins, except where required by local consumer protection law or in the case of a duplicate or accidental charge.",
        "If you believe you were charged in error, email us right away and we will review and resolve it promptly.",
      ],
    },
    {
      heading: "4. How to request a refund",
      paragraphs: [
        `Send an email to ${email} from the email address associated with your Civy account and include your receipt or transaction reference. Approved refunds are returned to your original payment method and typically appear within 5 to 10 business days depending on your bank or payment provider.`,
      ],
    },
  ];

  return (
    <LegalPageLayout
      title="Refund Policy"
      subtitle="Straightforward cancellation and refund terms for Civy Cloud subscriptions."
      lastUpdated="April 2026"
      activePath="/refunds"
      sections={sections}
    />
  );
}
