import type * as React from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LegalPageLayout, type LegalSection } from "@/components/legal/LegalPageLayout";
import { getContactEmail, getLegalEntityName } from "@/lib/edition";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("legal.pages.terms");
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
  };
}

export default async function TermsPage(): Promise<React.JSX.Element> {
  const t = await getTranslations("legal.pages.terms");
  const email = getContactEmail();
  const entity = getLegalEntityName();

  const sections: LegalSection[] = [
    {
      heading: t("s1Title"),
      paragraphs: [t("s1P1", { entity }), t("s1P2")],
    },
    {
      heading: t("s2Title"),
      paragraphs: [t("s2P1"), t("s2P2")],
    },
    {
      heading: t("s3Title"),
      paragraphs: [t("s3P1"), t("s3P2")],
    },
    {
      heading: t("s4Title"),
      paragraphs: [t("s4P1"), t("s4P2")],
    },
    {
      heading: t("s5Title"),
      paragraphs: [t("s5P1")],
    },
    {
      heading: t("s6Title"),
      paragraphs: [t("s6P1", { email })],
    },
  ];

  return (
    <LegalPageLayout
      title={t("title")}
      subtitle={t("subtitle")}
      lastUpdated={t("updatedDate")}
      activePath="/terms"
      sections={sections}
    />
  );
}
