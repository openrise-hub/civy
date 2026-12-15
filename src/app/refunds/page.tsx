import type * as React from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LegalPageLayout, type LegalSection } from "@/components/legal/LegalPageLayout";
import { getContactEmail, getLegalEntityName } from "@/lib/edition";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("legal.pages.refunds");
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
  };
}

export default async function RefundsPage(): Promise<React.JSX.Element> {
  const t = await getTranslations("legal.pages.refunds");
  const email = getContactEmail();
  const entity = getLegalEntityName();

  const sections: LegalSection[] = [
    {
      heading: t("s1Title"),
      paragraphs: [t("s1P1", { entity })],
    },
    {
      heading: t("s2Title"),
      paragraphs: [t("s2P1")],
    },
    {
      heading: t("s3Title"),
      paragraphs: [t("s3P1"), t("s3P2")],
    },
    {
      heading: t("s4Title"),
      paragraphs: [t("s4P1", { email })],
    },
  ];

  return (
    <LegalPageLayout
      title={t("title")}
      subtitle={t("subtitle")}
      lastUpdated={t("updatedDate")}
      activePath="/refunds"
      sections={sections}
    />
  );
}
