import type * as React from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LegalPageLayout, type LegalSection } from "@/components/legal/LegalPageLayout";
import { getAppUrl, getContactEmail, getLegalEntityName } from "@/lib/edition";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("legal.pages.legal");
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
  };
}

export default async function LegalPage(): Promise<React.JSX.Element> {
  const t = await getTranslations("legal.pages.legal");
  const email = getContactEmail();
  const entity = getLegalEntityName();
  const appUrl = getAppUrl();

  const sections: LegalSection[] = [
    {
      heading: t("s1Title"),
      paragraphs: [t("s1P1", { appUrl, entity }), t("s1P2", { email })],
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
      paragraphs: [
        t("s5P1", { appUrl }),
        t("s5P2"),
        t("s5P3"),
        t("s5P4", { email }),
      ],
    },
  ];

  return (
    <LegalPageLayout
      title={t("title")}
      subtitle={t("subtitle")}
      lastUpdated={t("updatedDate")}
      activePath="/legal"
      sections={sections}
    />
  );
}
