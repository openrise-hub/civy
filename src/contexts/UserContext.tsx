"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import type { Profile } from "@/lib/profile/actions";
import { RESUME_LIMITS } from "@/constants/limits";
import { isCommunityEdition } from "@/lib/edition";

interface UserContextValue {
  user: User | null;
  profile: Profile | null;
  isPremium: boolean;
  resumeCount: number;
  maxResumes: number;
  isAtLimit: boolean;
}

const UserContext = createContext<UserContextValue | undefined>(undefined);

export function UserProvider({
  user,
  profile,
  resumeCount = 0,
  children,
}: {
  user: User | null;
  profile: Profile | null;
  resumeCount?: number;
  children: ReactNode;
}): React.JSX.Element {
  const isPremium = isCommunityEdition() || (profile?.is_premium ?? false);
  const maxResumes = isPremium ? RESUME_LIMITS.PRO_MAX_RESUMES : RESUME_LIMITS.FREE_MAX_RESUMES;
  const isAtLimit = !isCommunityEdition() && resumeCount >= maxResumes;

  return (
    <UserContext.Provider value={{ user, profile, isPremium, resumeCount, maxResumes, isAtLimit }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser(): UserContextValue {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
}
