import { z } from "zod";
import { ALL_TEMPLATES, RESUME_LIMITS } from "@/constants/limits";
import { templateConfigSchema } from "@/lib/templates/schema";
import { isSafeAvatarUrlOrEmpty, isSafeUrlOrEmpty } from "@/lib/url-safety";

const MAX_JSONB_BYTES = 153_600;

const safeUrlSchema = z
  .string()
  .max(2048)
  .refine(isSafeUrlOrEmpty, { error: "URL must use a safe protocol (http, https, mailto, or tel)" });

const safeAvatarSchema = z
  .string()
  .max(56_000)
  .refine(isSafeAvatarUrlOrEmpty, { error: "Avatar must be an http/https URL or JPEG/PNG/WebP image" });

const itemMetadataSchema = z
  .object({
    color: z.string().max(20).optional(),
    align: z.enum(["left", "center", "right"]).optional(),
    colSpan: z.number().int().min(1).max(12).optional(),
  })
  .optional();

const stringItemTypes = [
  "heading",
  "sub-heading",
  "description",
  "location",
  "phone",
  "email",
] as const;

const stringItemSchema = z.object({
  id: z.string().min(1).max(50),
  visible: z.boolean(),
  type: z.enum(stringItemTypes),
  metadata: itemMetadataSchema,
  value: z.string().max(RESUME_LIMITS.MAX_TEXT_FIELD),
});

const dateRangeItemSchema = z.object({
  id: z.string().min(1).max(50),
  visible: z.boolean(),
  type: z.literal("date-range"),
  metadata: itemMetadataSchema,
  value: z.object({
    startDate: z.string().max(20),
    endDate: z.string().max(20).optional(),
    format: z.string().max(20).optional(),
  }),
});

const linkItemSchema = z.object({
  id: z.string().min(1).max(50),
  visible: z.boolean(),
  type: z.literal("link"),
  metadata: itemMetadataSchema,
  value: z.object({
    label: z.string().max(RESUME_LIMITS.MAX_TEXT_FIELD),
    url: safeUrlSchema,
  }),
});

const ratingItemSchema = z.object({
  id: z.string().min(1).max(50),
  visible: z.boolean(),
  type: z.literal("rating"),
  metadata: itemMetadataSchema,
  value: z.object({
    label: z.string().max(RESUME_LIMITS.MAX_TEXT_FIELD),
    score: z.number().min(0).max(10),
    max: z.number().min(1).max(10),
    display: z.enum(["stars", "bar", "dots"]),
  }),
});

const imageItemSchema = z.object({
  id: z.string().min(1).max(50),
  visible: z.boolean(),
  type: z.literal("image"),
  metadata: itemMetadataSchema,
  value: z.object({
    url: safeUrlSchema,
    alt: z.string().max(200).optional(),
    shape: z.enum(["circle", "square"]).optional(),
  }),
});

const separatorItemSchema = z.object({
  id: z.string().min(1).max(50),
  visible: z.boolean(),
  type: z.literal("separator"),
  metadata: itemMetadataSchema,
  value: z.null(),
});

const tagsItemSchema = z.object({
  id: z.string().min(1).max(50),
  visible: z.boolean(),
  type: z.literal("tags"),
  metadata: itemMetadataSchema,
  value: z.object({
    name: z.string().max(100).optional(),
    items: z.array(z.string().max(100)).max(50),
    display: z.enum([
      "text",
      "badge",
      "pill",
      "outline",
      "soft",
      "dot",
      "compact",
      "block",
      "sep",
    ]),
  }),
});

const itemSchema = z.discriminatedUnion("type", [
  stringItemSchema,
  dateRangeItemSchema,
  linkItemSchema,
  ratingItemSchema,
  imageItemSchema,
  separatorItemSchema,
  tagsItemSchema,
]);

const sectionContentSchema = z.object({
  id: z.string().min(1).max(50),
  layout: z.enum(["list", "grid", "inline"]),
  columns: z.number().int().min(1).max(4).optional(),
  items: z.array(itemSchema).max(RESUME_LIMITS.MAX_ITEMS_PER_SECTION),
});

export const sectionSchema = z.object({
  id: z.string().min(1).max(50),
  title: z.string().max(RESUME_LIMITS.MAX_SECTION_TITLE),
  visible: z.boolean(),
  content: sectionContentSchema,
});

export const personalInfoSchema = z.object({
  fullName: z.string().max(RESUME_LIMITS.MAX_FULL_NAME),
  jobTitle: z.string().max(RESUME_LIMITS.MAX_JOB_TITLE).optional(),
  avatar: safeAvatarSchema.optional(),
  details: z.array(itemSchema).max(RESUME_LIMITS.MAX_PERSONAL_DETAILS),
});

const sharePrivacySchema = z
  .object({
    hideEmail: z.boolean().optional(),
    hidePhone: z.boolean().optional(),
    hideLocation: z.boolean().optional(),
    passcodeHash: z.string().max(128).optional(),
    expiresAt: z.string().max(40).optional(),
    reviewEnabled: z.boolean().optional(),
    reviewToken: z.string().max(64).optional(),
  })
  .optional();

const coverLetterSchema = z
  .object({
    recipientName: z.string().max(120),
    companyName: z.string().max(120),
    roleTitle: z.string().max(120),
    date: z.string().max(40),
    salutation: z.string().max(120),
    body: z.string().max(10_000),
    signOff: z.string().max(120),
  })
  .optional();

const metadataSchema = z.object({
  template: z.enum(ALL_TEMPLATES),
  templateConfig: templateConfigSchema.partial().optional(),
  showFooter: z.boolean().optional(),
  showTopNote: z.boolean().optional(),
  typography: z.object({
    fontFamily: z.string().max(50),
    fontSize: z.enum(["sm", "md", "lg"]),
  }),
  colors: z.object({
    background: z.string().max(20),
    text: z.string().max(20),
    accents: z.array(z.string().max(20)).max(10),
  }),
  sharePrivacy: sharePrivacySchema,
});

const reviewNoteSchema = z.object({
  id: z.string().min(1).max(64),
  sectionTitle: z.string().min(1).max(80),
  authorName: z.string().min(1).max(60),
  comment: z.string().min(1).max(400),
  createdAt: z.string().max(40),
});

export const resumeDataSchema = z
  .object({
    metadata: metadataSchema,
    personal: personalInfoSchema,
    sections: z.array(sectionSchema).max(RESUME_LIMITS.MAX_SECTIONS),
    coverLetter: coverLetterSchema,
    reviewNotes: z.array(reviewNoteSchema).max(50).optional(),
  })
  .refine((data) => JSON.stringify(data).length <= MAX_JSONB_BYTES, {
    error: `Resume data exceeds ${MAX_JSONB_BYTES} byte limit`,
  });

export const saveResumeUpdatesSchema = z
  .object({
    title: z
      .string()
      .min(1, "Title cannot be empty")
      .max(RESUME_LIMITS.MAX_SECTION_TITLE, "Title is too long")
      .optional(),
    data: resumeDataSchema.optional(),
  })
  .refine((u) => u.title !== undefined || u.data !== undefined, {
    error: "At least one of title or data must be provided",
  });

export type SaveResumeUpdates = z.infer<typeof saveResumeUpdatesSchema>;
