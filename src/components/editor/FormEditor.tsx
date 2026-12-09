"use client";

import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Popover, PopoverTrigger, PopoverPopup } from "@/components/ui/popover";
import { useResumeStore, SECTION_TEMPLATES } from "@/stores/useResumeStore";
import { PersonalInfoForm } from "@/components/editor/forms/PersonalInfoForm";
import { SectionManager } from "@/components/editor/SectionManager";
import { ShareModal } from "@/components/editor/ShareModal";
import { useSave } from "@/contexts/SaveContext";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  PlusIcon,
  ArrowLeftIcon,
  SaveIcon,
  PencilIcon,
  MenuIcon,
  BriefcaseIcon,
  GraduationCapIcon,
  WrenchIcon,
  TextIcon,
} from "lucide-react";

interface FormEditorProps {
  resumeId: string;
  initialIsPublic: boolean;
  initialSlug: string | null;
}

const SECTION_ICONS: Record<string, React.ReactNode> = {
  experience: <BriefcaseIcon className="size-4" />,
  education: <GraduationCapIcon className="size-4" />,
  skills: <WrenchIcon className="size-4" />,
  summary: <TextIcon className="size-4" />,
  custom: <PlusIcon className="size-4" />,
};

function FormEditorToolbar({
  resumeId,
  initialIsPublic,
  initialSlug,
  isMobile,
  onSave,
  onAddSection,
}: {
  resumeId: string;
  initialIsPublic: boolean;
  initialSlug: string | null;
  isMobile: boolean;
  onSave: () => void;
  onAddSection: (type: string, title?: string) => void;
}): React.JSX.Element {
  const t = useTranslations("editor.formEditor");

  return (
    <div className="flex items-center gap-2">
      <ShareModal
        resumeId={resumeId}
        initialIsPublic={initialIsPublic}
        initialSlug={initialSlug}
        iconOnly={isMobile}
      />
      <Button size="sm" variant="outline" onClick={onSave}>
        <SaveIcon className="size-4" />
        {!isMobile ? <span>Save</span> : null}
      </Button>
      {isMobile ? (
        <Popover>
          <PopoverTrigger
            render={
              <Button size="icon-sm" variant="outline">
                <MenuIcon className="size-4" />
              </Button>
            }
          />
          <PopoverPopup align="end" side="bottom" sideOffset={4} className="w-auto p-0">
            <div className="flex flex-col gap-0.5 min-w-44 p-1">
              {Object.keys(SECTION_TEMPLATES).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    onAddSection(key, t(key));
                  }}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm hover:bg-muted transition-colors text-left"
                >
                  {SECTION_ICONS[key] ?? <PlusIcon className="size-4" />}
                  {t(key)}
                </button>
              ))}
            </div>
          </PopoverPopup>
        </Popover>
      ) : (
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            onAddSection("custom");
          }}
          className="add-section-btn"
        >
          <PlusIcon className="size-4" />
          <span>{t("addSection")}</span>
        </Button>
      )}
    </div>
  );
}

function EditableResumeTitle({
  title,
  onSaveTitle,
}: {
  title: string;
  onSaveTitle: (nextTitle: string) => void;
}): React.JSX.Element {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditingTitle && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditingTitle]);

  const handleSave = (): void => {
    if (titleValue.trim()) onSaveTitle(titleValue.trim());
    else setTitleValue(title);
    setIsEditingTitle(false);
  };

  if (isEditingTitle) {
    return (
      <Input
        ref={inputRef}
        value={titleValue}
        onChange={(e) => { setTitleValue(e.target.value); }}
        onBlur={handleSave}
        onKeyDown={(e) => {
          if (e.key === "Enter") handleSave();
          else if (e.key === "Escape") {
            setTitleValue(title);
            setIsEditingTitle(false);
          }
        }}
        maxLength={100}
        className="h-8 text-lg font-semibold w-48"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        setTitleValue(title);
        setIsEditingTitle(true);
      }}
      className="flex items-center gap-2 text-lg font-semibold hover:text-muted-foreground transition-colors group min-w-0 flex-1"
    >
      <span className="truncate">{title || "Untitled Resume"}</span>
      <PencilIcon className="size-3 opacity-0 group-hover:opacity-50 transition-opacity" />
    </button>
  );
}

export function FormEditor({
  resumeId,
  initialIsPublic,
  initialSlug,
}: FormEditorProps): React.JSX.Element {
  const { resume, addSection } = useResumeStore();
  const updateTitle = useResumeStore((state) => state.setResume);
  const { saveNow } = useSave();
  const router = useRouter();
  const isMobile = useIsMobile();

  return (
    <div className="flex h-full flex-col bg-muted/30">
      <div className="grid grid-cols-[1fr_auto] items-center border-b bg-background px-3 py-2 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Button
            size="icon"
            variant="ghost"
            onClick={() => {
              void saveNow().then(() => { router.push("/dashboard"); });
            }}
          >
            <ArrowLeftIcon className="size-4" />
          </Button>
          <EditableResumeTitle
            title={resume.title}
            onSaveTitle={(nextTitle) => { updateTitle({ ...resume, title: nextTitle }); }}
          />
        </div>
        <FormEditorToolbar
          resumeId={resumeId}
          initialIsPublic={initialIsPublic}
          initialSlug={initialSlug}
          isMobile={isMobile}
          onSave={() => { void saveNow(); }}
          onAddSection={addSection}
        />
      </div>

      <ScrollArea className="flex-1">
        <div className="p-3 space-y-3">
          <PersonalInfoForm />
          <Separator />
          <SectionManager />
        </div>
      </ScrollArea>
    </div>
  );
}
