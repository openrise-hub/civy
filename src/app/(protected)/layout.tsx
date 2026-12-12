import type * as React from "react";
import { redirect } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { getUser } from "@/lib/auth/actions";
import { getProfile } from "@/lib/profile/actions";
import { getResumeCount } from "@/lib/resumes/actions";
import { UserProvider } from "@/contexts/UserContext";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}): Promise<React.JSX.Element> {
  const user = await getUser();

  if (!user) {
    redirect("/login");
  }

  const [profile, resumeCount, locale, messages] = await Promise.all([
    getProfile(),
    getResumeCount(),
    getLocale(),
    getMessages(),
  ]);

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <UserProvider user={user} profile={profile} resumeCount={resumeCount}>
        {children}
      </UserProvider>
    </NextIntlClientProvider>
  );
}
