import type * as React from "react";
import type { Metadata } from "next";
import { LegalPageLayout, type LegalSection } from "@/components/legal/LegalPageLayout";
import { getContactEmail, getLegalEntityName } from "@/lib/edition";

export const metadata: Metadata = {
  title: "Privacy Policy - civy.live",
  description: "How Civy collects, processes, stores, and protects your account and resume data.",
};

export default function PrivacyPage(): React.JSX.Element {
  const email = getContactEmail();
  const entity = getLegalEntityName();

  const sections: LegalSection[] = [
    {
      heading: "1. What we collect",
      paragraphs: [
        `${entity} collects only the information needed to operate the Civy resume builder: your email address, authentication metadata, profile preferences (language and theme), subscription status, and the resume content, folders, custom templates, and version snapshots you choose to create.`,
        "If you publish a resume to a public share link, we also record aggregate view and download counts for your analytics dashboard.",
      ],
    },
    {
      heading: "2. How we use your data",
      paragraphs: [
        "We use your information strictly to render, save, export, and host your resumes, deliver account emails (confirmation and password resets), prevent abuse, and manage active subscriptions.",
        "We do not sell your personal information or resume data to third parties, recruiters, or data brokers.",
      ],
    },
    {
      heading: "3. Third-party infrastructure",
      paragraphs: [
        "Civy Cloud uses managed infrastructure providers to run the service: Supabase for database and authentication, Vercel for hosting and privacy-focused aggregate analytics, OpenRouter when you explicitly invoke an AI editing feature, and our configured payment provider for subscription billing.",
        "When you run an AI feature, only the text required for that request is sent to the configured AI provider. If you self-host the Community Edition, your data stays on the infrastructure and API keys you configure.",
      ],
    },
    {
      heading: "4. Public share links",
      paragraphs: [
        "Resumes are private by default. When you explicitly enable public sharing for a resume, anyone with its share link can view the published resume fields and download the PDF. You can disable sharing or change the share link at any time from the editor.",
      ],
    },
    {
      heading: "5. Data export and deletion",
      paragraphs: [
        "You can export a complete JSON copy of your account profile, resumes, revision history, and analytics events at any time from Dashboard -> Settings -> Export Data.",
        "You can permanently delete your account and associated data at any time from Dashboard -> Settings -> Danger Zone.",
      ],
    },
    {
      heading: "6. Contact",
      paragraphs: [
        `For privacy questions, data access requests, or deletion assistance, contact ${email}.`,
      ],
    },
  ];

  return (
    <LegalPageLayout
      title="Privacy Policy"
      subtitle="Clear, plain-language documentation of what data Civy stores and how you stay in control of it."
      lastUpdated="April 2026"
      activePath="/privacy"
      sections={sections}
    />
  );
}
