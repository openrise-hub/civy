import { describe, expect, it } from "vitest";
import {
  detectNameFromEmail,
  isUnsafeOrProfane,
  resolveShowcasePersonName,
  sanitizeDisplayNameInput,
} from "../email-name-detector";

describe("email-name-detector", () => {
  describe("rejects vulgar, profane, and evasive handles", () => {
    it.each([
      "cocklicker@gmail.com",
      "c.o.c.k.licker@gmail.com",
      "c0ckl1cker@gmail.com",
      "cock@gmail.com",
      "carlos.cock@gmail.com",
      "fuckboy99@gmail.com",
      "fuuuuck@example.com",
      "putamierda@hotmail.com",
      "shithead.jones@gmail.com",
      "carlos.asshole@gmail.com",
      "pendejo99@gmail.com",
      "verga.grande@gmail.com",
      "bitchboy@yahoo.com",
      "asshat@gmail.com",
    ])("returns null for unsafe email %s", (email) => {
      expect(isUnsafeOrProfane(email.split("@")[0] ?? "")).toBe(true);
      expect(detectNameFromEmail(email)).toBeNull();
    });

    it("does not trigger Scunthorpe false positives on real names", () => {
      expect(detectNameFromEmail("cassandra.jones@gmail.com")?.fullName).toBe("Cassandra Jones");
      expect(detectNameFromEmail("hassan.ali@gmail.com")?.fullName).toBe("Hassan Ali");
      expect(detectNameFromEmail("john.hancock@gmail.com")?.fullName).toBe("John Hancock");
      expect(detectNameFromEmail("charles.dickens@gmail.com")?.fullName).toBe("Charles Dickens");
      expect(detectNameFromEmail("clara.peacock@gmail.com")?.fullName).toBe("Clara Peacock");
      expect(detectNameFromEmail("david.cummings@gmail.com")?.fullName).toBe("David Cummings");
    });
  });

  describe("rejects non-name handles, gamertags, and role addresses", () => {
    it.each([
      "labestiaelc@gmail.com",
      "bestia.elc@gmail.com",
      "el.diablo@gmail.com",
      "xX_dark_slayer99@gmail.com",
      "ninja_master@gmail.com",
      "supercool123@yahoo.com",
      "gamer.pro@gmail.com",
      "qwertyuiop@gmail.com",
      "asdfgh@gmail.com",
      "99carlos@gmail.com",
      "c4rlos@gmail.com",
      "support@civy.live",
      "admin@company.com",
      "noreply@acme.io",
      "hello@studio.co",
      "hr@corp.com",
      "info@example.org",
      "",
      "notanemail",
    ])("returns null for non-person handle %s", (email) => {
      expect(detectNameFromEmail(email)).toBeNull();
    });
  });

  describe("detects real names accurately", () => {
    it("parses delimited first and last names cleanly", () => {
      expect(detectNameFromEmail("carlos.bolivar@gmail.com")).toEqual({
        fullName: "Carlos Bolivar",
        confidence: "high",
        source: "email",
      });
      expect(detectNameFromEmail("maria_garcia94@outlook.com")?.fullName).toBe("Maria Garcia");
      expect(detectNameFromEmail("john.doe+civy@gmail.com")?.fullName).toBe("John Doe");
      expect(detectNameFromEmail("clara.lindqvist@eth.ch")?.fullName).toBe("Clara Lindqvist");
      expect(detectNameFromEmail("priya.patel@tech.io")?.fullName).toBe("Priya Patel");
      expect(detectNameFromEmail("CarlosBolivar@gmail.com")?.fullName).toBe("Carlos Bolivar");
      expect(detectNameFromEmail("minh.le@studio.vn")?.fullName).toBe("Minh Le");
    });

    it("handles initials and multi-part surname particles", () => {
      expect(detectNameFromEmail("c.bolivar@company.com")?.fullName).toBe("C. Bolivar");
      expect(detectNameFromEmail("carlos.b@company.com")?.fullName).toBe("Carlos B.");
      expect(detectNameFromEmail("elena.van.der.berg@studio.nl")?.fullName).toBe(
        "Elena van der Berg",
      );
      expect(detectNameFromEmail("carlos.de.la.cruz@gmail.com")?.fullName).toBe(
        "Carlos de la Cruz",
      );
    });

    it("splits concatenated known first and last names", () => {
      expect(detectNameFromEmail("carlosbolivar@gmail.com")?.fullName).toBe("Carlos Bolivar");
      expect(detectNameFromEmail("johnsmith@gmail.com")?.fullName).toBe("John Smith");
      expect(detectNameFromEmail("mariagarcia@hotmail.com")?.fullName).toBe("Maria Garcia");
    });

    it("recognizes single known given names at medium confidence", () => {
      expect(detectNameFromEmail("carlos@gmail.com")).toEqual({
        fullName: "Carlos",
        confidence: "medium",
        source: "email",
      });
      expect(detectNameFromEmail("sofia98@icloud.com")).toEqual({
        fullName: "Sofia",
        confidence: "medium",
        source: "email",
      });
    });
  });

  describe("sanitizes explicit signup name and mode resolution", () => {
    it("accepts clean display names and rejects unsafe ones", () => {
      expect(sanitizeDisplayNameInput("Carlos  Bolivar")).toEqual({
        fullName: "Carlos Bolivar",
        confidence: "high",
        source: "signup-input",
      });
      expect(sanitizeDisplayNameInput("Cocklicker")).toBeNull();
      expect(sanitizeDisplayNameInput("Labestia Gamer")).toBeNull();
      expect(sanitizeDisplayNameInput("A")).toBeNull();
    });

    it("prefers clean signup name in signup mode and falls back to email detector in signin mode", () => {
      expect(
        resolveShowcasePersonName({
          activeTab: "signup",
          displayName: "Ana Sofia Vega",
          email: "labestiaelc@gmail.com",
        })?.fullName,
      ).toBe("Ana Sofia Vega");

      expect(
        resolveShowcasePersonName({
          activeTab: "signin",
          displayName: "Should Ignore",
          email: "labestiaelc@gmail.com",
        }),
      ).toBeNull();

      expect(
        resolveShowcasePersonName({
          activeTab: "signin",
          displayName: "",
          email: "carlos.bolivar@gmail.com",
        })?.fullName,
      ).toBe("Carlos Bolivar");
    });
  });
});
