import { describe, expect, it } from "vitest";
import {
  ALL_TEMPLATES,
  FREE_TEMPLATES,
  PRO_TEMPLATES,
  isProTemplate,
} from "@/constants/limits";
import { templateRegistry, getTemplateConfig } from "@/lib/templates/registry";
import { resolveTemplateConfig } from "@/lib/templates/resolver";
import { templateConfigSchema } from "@/lib/templates/schema";
import {
  getLayoutBadgeLabel,
  getLayoutVariant,
  groupSectionItems,
  isSidebarLayout,
  partitionSidebarSections,
} from "@/lib/templates/entry-layout";
import type { Item, Section } from "@/types/resume";

describe("template registry and architecture", () => {
  it("registers all 23 templates with valid schemas and matching ids", () => {
    expect(ALL_TEMPLATES).toHaveLength(23);
    expect(FREE_TEMPLATES).toHaveLength(9);
    expect(PRO_TEMPLATES).toHaveLength(14);

    for (const id of ALL_TEMPLATES) {
      const entry = templateRegistry[id];
      expect(entry.id).toBe(id);
      expect(entry.isPro).toBe(isProTemplate(id));
      const parsed = templateConfigSchema.safeParse(entry.config);
      expect(parsed.success).toBe(true);
      const resolved = resolveTemplateConfig(id);
      expect(resolved.theme).toBe(id);
    }
  });

  it("covers all 7 structural layout variants across the gallery", () => {
    const variants = new Set(
      ALL_TEMPLATES.map((id) => getLayoutVariant(getTemplateConfig(id))),
    );
    expect(variants).toEqual(
      new Set([
        "single-classic",
        "two-column-header",
        "banner-header",
        "sidebar-left",
        "sidebar-right",
        "swiss-grid",
        "timeline",
      ]),
    );
  });

  it("classifies Free vs Pro templates accurately", () => {
    for (const id of FREE_TEMPLATES) {
      expect(isProTemplate(id)).toBe(false);
    }
    for (const id of PRO_TEMPLATES) {
      expect(isProTemplate(id)).toBe(true);
    }
    expect(isProTemplate("unknown-template")).toBe(false);
  });

  it("enforces tight, balanced line spacing across every template", () => {
    for (const id of ALL_TEMPLATES) {
      const config = getTemplateConfig(id);
      const lineSpacing = Number.parseFloat(config.typography.lineSpacing);
      expect(lineSpacing).toBeGreaterThanOrEqual(1.2);
      expect(lineSpacing).toBeLessThanOrEqual(1.45);
    }
  });

  it("returns readable layout badges and sidebar flags", () => {
    expect(getLayoutBadgeLabel("sidebar-left")).toBe("Left Sidebar");
    expect(getLayoutBadgeLabel("swiss-grid")).toBe("Swiss Grid");
    expect(getLayoutBadgeLabel("timeline")).toBe("Timeline");
    expect(isSidebarLayout("sidebar-left")).toBe(true);
    expect(isSidebarLayout("sidebar-right")).toBe(true);
    expect(isSidebarLayout("banner-header")).toBe(false);
  });
});

describe("entry grouping and sidebar partitioning", () => {
  it("groups heading, date-range, sub-heading, location, and body into one entry", () => {
    const items: Item[] = [
      { id: "1", visible: true, type: "heading", value: "Staff Engineer" },
      { id: "2", visible: true, type: "sub-heading", value: "Acme Corp" },
      { id: "3", visible: true, type: "location", value: "Remote" },
      { id: "4", visible: true, type: "date-range", value: { startDate: "2022-01" } },
      { id: "5", visible: true, type: "description", value: "- Led platform rewrite" },
      { id: "6", visible: true, type: "heading", value: "Senior Engineer" },
      { id: "7", visible: true, type: "description", value: "- Scaled billing API" },
    ];

    const groups = groupSectionItems(items);
    expect(groups).toHaveLength(2);
    const first = groups[0];
    const second = groups[1];
    expect(first?.kind).toBe("entry");
    expect(second?.kind).toBe("entry");
    if (first?.kind === "entry") {
      expect(first.heading.value).toBe("Staff Engineer");
      expect(first.subHeading?.value).toBe("Acme Corp");
      expect(first.location?.value).toBe("Remote");
      expect(first.dateRange?.type).toBe("date-range");
      expect(first.body).toHaveLength(1);
    }
    if (second?.kind === "entry") {
      expect(second.heading.value).toBe("Senior Engineer");
      expect(second.body).toHaveLength(1);
    }
  });

  it("partitions skills and languages into sidebar while keeping experience in main", () => {
    const sections: Section[] = [
      {
        id: "exp",
        title: "Work Experience",
        visible: true,
        content: {
          id: "c1",
          layout: "list",
          items: [{ id: "i1", visible: true, type: "heading", value: "Engineer" }],
        },
      },
      {
        id: "skills",
        title: "Skills",
        visible: true,
        content: {
          id: "c2",
          layout: "grid",
          items: [
            {
              id: "i2",
              visible: true,
              type: "tags",
              value: { items: ["TypeScript", "React"], display: "pill" },
            },
          ],
        },
      },
      {
        id: "lang",
        title: "Languages",
        visible: true,
        content: {
          id: "c3",
          layout: "list",
          items: [{ id: "i3", visible: true, type: "description", value: "English, Spanish" }],
        },
      },
    ];

    const { main, sidebar } = partitionSidebarSections(sections);
    expect(main.map((s) => s.id)).toEqual(["exp"]);
    expect(sidebar.map((s) => s.id)).toEqual(["skills", "lang"]);
  });
});
