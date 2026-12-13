import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getAppUrl,
  getCivyEdition,
  getContactEmail,
  getLegalEntityName,
  isCloudEdition,
  isCommunityEdition,
} from "../edition";

describe("edition helpers", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("defaults to cloud edition when unset or unknown", () => {
    vi.stubEnv("NEXT_PUBLIC_CIVY_EDITION", "");
    expect(getCivyEdition()).toBe("cloud");
    expect(isCloudEdition()).toBe(true);
    expect(isCommunityEdition()).toBe(false);

    vi.stubEnv("NEXT_PUBLIC_CIVY_EDITION", "enterprise");
    expect(getCivyEdition()).toBe("cloud");
  });

  it("enables community edition case-insensitively", () => {
    vi.stubEnv("NEXT_PUBLIC_CIVY_EDITION", "  Community ");
    expect(getCivyEdition()).toBe("community");
    expect(isCommunityEdition()).toBe(true);
    expect(isCloudEdition()).toBe(false);
  });

  it("resolves canonical app URL with trailing slashes stripped", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    expect(getAppUrl()).toBe("https://civy.live");

    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://selfhosted.example.com///");
    expect(getAppUrl()).toBe("https://selfhosted.example.com");

    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://app.example.com/");
    expect(getAppUrl()).toBe("https://app.example.com");
  });

  it("resolves contact email and legal entity with defaults", () => {
    vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "");
    vi.stubEnv("NEXT_PUBLIC_LEGAL_ENTITY", "");
    expect(getContactEmail()).toBe("hello@civy.live");
    expect(getLegalEntityName()).toBe("Civy");

    vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "support@acme.dev");
    vi.stubEnv("NEXT_PUBLIC_LEGAL_ENTITY", "Acme Labs");
    expect(getContactEmail()).toBe("support@acme.dev");
    expect(getLegalEntityName()).toBe("Acme Labs");
  });
});
