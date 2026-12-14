import type { TemplateConfig } from "@/types/template";

export type StringItemType =
  | "heading"
  | "sub-heading"
  | "description"
  | "location"
  | "phone"
  | "email";

export type ItemType =
  | StringItemType
  | "date-range"
  | "link"
  | "tags"
  | "rating"
  | "separator"
  | "image";

export interface ItemMetadata {
  color?: string;
  align?: "left" | "center" | "right";
  colSpan?: number;
}

interface BaseItem {
  id: string;
  visible: boolean;
  metadata?: ItemMetadata;
}

export interface StringItem extends BaseItem {
  type: StringItemType;
  value: string;
}

export interface DateRangeItem extends BaseItem {
  type: "date-range";
  value: {
    startDate: string;
    endDate?: string | undefined;
    format?: string;
  };
}

export interface LinkItem extends BaseItem {
  type: "link";
  value: {
    label: string;
    url: string;
  };
}

export interface RatingItem extends BaseItem {
  type: "rating";
  value: {
    label: string;
    score: number;
    max: number;
    display: "stars" | "bar" | "dots";
  };
}

export interface ImageItem extends BaseItem {
  type: "image";
  value: {
    url: string;
    alt?: string;
    shape?: "circle" | "square";
  };
}

export interface SeparatorItem extends BaseItem {
  type: "separator";
  value: null;
}

export type TagDisplayStyle =
  | "text"
  | "badge"
  | "pill"
  | "outline"
  | "soft"
  | "dot"
  | "compact"
  | "block"
  | "sep";

export interface TagsItem extends BaseItem {
  type: "tags";
  value: {
    name?: string;
    items: string[];
    display: TagDisplayStyle;
  };
}

export type Item =
  | StringItem
  | DateRangeItem
  | LinkItem
  | RatingItem
  | ImageItem
  | SeparatorItem
  | TagsItem;

export type SectionLayout = "list" | "grid" | "inline";

export interface SectionContent {
  id: string;
  layout: SectionLayout;
  columns?: number;
  items: Item[];
}

export interface Section {
  id: string;
  title: string;
  visible: boolean;
  content: SectionContent;
}

export interface PersonalInfo {
  fullName: string;
  jobTitle?: string;
  avatar?: string;
  details: Item[];
}

export interface SharePrivacySettings {
  hideEmail?: boolean;
  hidePhone?: boolean;
  hideLocation?: boolean;
  passcodeHash?: string;
  expiresAt?: string;
  reviewEnabled?: boolean;
  reviewToken?: string;
}

export interface CoverLetterData {
  recipientName: string;
  companyName: string;
  roleTitle: string;
  date: string;
  salutation: string;
  body: string;
  signOff: string;
}

export interface ResumeMetadata {
  template: string;
  templateConfig?: Partial<TemplateConfig> | undefined;
  showFooter: boolean;
  showTopNote: boolean;
  typography: {
    fontFamily: string;
    fontSize: "sm" | "md" | "lg";
  };
  colors: {
    background: string;
    text: string;
    accents: string[];
  };
  sharePrivacy?: SharePrivacySettings | undefined;
}

export interface Resume {
  id: string;
  userId: string;
  title: string;
  isPublic: boolean;
  metadata: ResumeMetadata;
  personal: PersonalInfo;
  sections: Section[];
  coverLetter?: CoverLetterData | undefined;
  createdAt: string;
  updatedAt: string;
}
