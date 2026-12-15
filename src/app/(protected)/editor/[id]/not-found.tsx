import Link from "next/link";
import { getTranslations } from "next-intl/server";

export default async function NotFound() {
  const t = await getTranslations("editor.header");

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="text-center space-y-4">
        <h2 className="text-2xl font-bold">{t("notFoundTitle")}</h2>
        <p className="text-muted-foreground">{t("notFoundDescription")}</p>
        <Link href="/dashboard" className="inline-block rounded-lg bg-primary text-primary-foreground px-6 py-2 text-sm font-medium">
          {t("backToDashboard")}
        </Link>
      </div>
    </div>
  );
}
