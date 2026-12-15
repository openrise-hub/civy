"use client";

import type * as React from "react";
import { useRef } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { LogOut, Settings, LayoutDashboard } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { getGravatarUrl } from "@/lib/gravatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/menu";
import { signOut } from "@/lib/auth/actions";
import { useUser } from "@/contexts/UserContext";

function resolveDisplayName(metadata: unknown, email: string, fallback: string): string {
  if (typeof metadata === "object" && metadata !== null && "display_name" in metadata) {
    const raw = (metadata as { display_name?: unknown }).display_name;
    if (typeof raw === "string" && raw.trim().length > 0) {
      return raw.trim();
    }
  }
  const localPart = email.split("@")[0];
  return localPart && localPart.length > 0 ? localPart : fallback;
}

export function UserNav(): React.JSX.Element {
  const t = useTranslations("common");
  const { user } = useUser();
  const logoutFormRef = useRef<HTMLFormElement>(null);
  const email = user?.email ?? "";
  const name = resolveDisplayName(user?.user_metadata, email, t("userFallback"));
  const initials = name.slice(0, 2).toUpperCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer hover:opacity-80 transition-opacity">
        <Avatar className="size-8 border border-border bg-card">
          <AvatarImage src={getGravatarUrl(email)} alt={name} />
          <AvatarFallback className="bg-transparent text-xs font-medium">{initials}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="end" sideOffset={8}>
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none truncate max-w-[200px]">{name}</p>
              <p className="text-xs leading-none text-muted-foreground truncate max-w-[200px]">{email}</p>
            </div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem render={<Link href="/dashboard" />}>
            <LayoutDashboard className="size-4" />
            {t("navDashboard")}
          </DropdownMenuItem>
          <DropdownMenuItem render={<Link href="/dashboard/settings" />}>
            <Settings className="size-4" />
            {t("navSettings")}
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <form ref={logoutFormRef} action={signOut} className="hidden" />
        <DropdownMenuItem
          className="text-start cursor-pointer"
          onClick={() => {
            logoutFormRef.current?.requestSubmit();
          }}
        >
          <LogOut className="size-4" />
          {t("logOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
