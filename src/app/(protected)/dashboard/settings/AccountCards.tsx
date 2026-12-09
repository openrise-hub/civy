"use client";

import type React from "react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Mail, Shield, User } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldLabel } from "@/components/ui/field";
import { toastManager } from "@/components/ui/toast";
import { useUser } from "@/contexts/UserContext";
import { changeEmail, updatePassword } from "@/lib/auth/actions";
import { updateDisplayName } from "@/lib/profile/actions";

export function ProfileCard(): React.JSX.Element {
  const { user } = useUser();
  const t = useTranslations("settings");
  const tCommon = useTranslations("common");
  const router = useRouter();

  const initialName =
    typeof user?.user_metadata.display_name === "string"
      ? user.user_metadata.display_name
      : "";
  const [displayName, setDisplayName] = useState(initialName);
  const [pending, startTransition] = useTransition();

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>): void => {
    e.preventDefault();
    startTransition(async () => {
      const result = await updateDisplayName(displayName);
      if (result.error) {
        toastManager.add({ type: "error", title: result.error });
        return;
      }
      toastManager.add({ type: "success", title: t("savedSuccess") });
      router.refresh();
    });
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <User className="size-5 text-muted-foreground" />
          <CardTitle>{t("profile")}</CardTitle>
        </div>
        <CardDescription>{t("profileDescription")}</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          <Field>
            <FieldLabel>{t("displayName")}</FieldLabel>
            <Input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={t("displayNamePlaceholder")}
              maxLength={100}
            />
          </Field>
          <Field>
            <FieldLabel>{t("emailReadOnly")}</FieldLabel>
            <Input value={user?.email ?? ""} disabled className="opacity-64" />
          </Field>
        </CardContent>
        <CardFooter>
          <Button type="submit" disabled={pending}>
            {pending ? t("saving") : tCommon("save")}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

export function EmailChangeCard(): React.JSX.Element {
  const t = useTranslations("settings");
  const [newEmail, setNewEmail] = useState("");
  const [pending, startTransition] = useTransition();

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>): void => {
    e.preventDefault();
    startTransition(async () => {
      const result = await changeEmail(newEmail);
      if (result.error) {
        toastManager.add({ type: "error", title: result.error });
        return;
      }
      toastManager.add({ type: "success", title: t("emailChangeConfirmation") });
      setNewEmail("");
    });
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Mail className="size-5 text-muted-foreground" />
          <CardTitle>{t("changeEmail")}</CardTitle>
        </div>
        <CardDescription>{t("changeEmailDescription")}</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent>
          <Field>
            <FieldLabel>{t("newEmail")}</FieldLabel>
            <Input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder={t("newEmailPlaceholder")}
              required
            />
          </Field>
        </CardContent>
        <CardFooter>
          <Button type="submit" disabled={pending || !newEmail.trim()}>
            {pending ? t("saving") : t("updateEmail")}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

export function PasswordCard(): React.JSX.Element | null {
  const { user } = useUser();
  const t = useTranslations("settings");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pending, startTransition] = useTransition();

  if (user?.app_metadata.provider !== "email") return null;

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toastManager.add({ type: "error", title: t("passwordMismatch") });
      return;
    }
    startTransition(async () => {
      const result = await updatePassword(newPassword);
      if (result.error) {
        toastManager.add({ type: "error", title: result.error });
        return;
      }
      toastManager.add({ type: "success", title: t("passwordChanged") });
      setNewPassword("");
      setConfirmPassword("");
    });
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Shield className="size-5 text-muted-foreground" />
          <CardTitle>{t("security")}</CardTitle>
        </div>
        <CardDescription>{t("securityDescription")}</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          <Field>
            <FieldLabel>{t("newPassword")}</FieldLabel>
            <Input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength={6}
            />
          </Field>
          <Field>
            <FieldLabel>{t("confirmPassword")}</FieldLabel>
            <Input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength={6}
            />
          </Field>
        </CardContent>
        <CardFooter>
          <Button type="submit" disabled={pending}>
            {pending ? t("saving") : t("changePassword")}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
