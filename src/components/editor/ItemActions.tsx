"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { ArrowDownIcon, ArrowUpIcon, CopyIcon, EyeIcon, EyeOffIcon, TrashIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ItemActions({
  visible = true,
  onRemove,
  onDuplicate,
  onToggleVisibility,
  onMoveUp,
  onMoveDown,
  className,
}: {
  visible?: boolean;
  onRemove: (e: React.MouseEvent) => void;
  onDuplicate: (e: React.MouseEvent) => void;
  onToggleVisibility: (e: React.MouseEvent) => void;
  onMoveUp?: (() => void) | undefined;
  onMoveDown?: (() => void) | undefined;
  className?: string;
}): React.JSX.Element {
  const t = useTranslations("editor.formEditor");

  return (
    <div className={cn("flex items-center gap-0.5", className)}>
      {onMoveUp ? (
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={onMoveUp}
          className="text-muted-foreground hover:text-foreground"
          aria-label={t("moveUpAria")}
          title={t("moveUp")}
        >
          <ArrowUpIcon className="size-3.5" />
        </Button>
      ) : null}
      {onMoveDown ? (
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={onMoveDown}
          className="text-muted-foreground hover:text-foreground"
          aria-label={t("moveDownAria")}
          title={t("moveDown")}
        >
          <ArrowDownIcon className="size-3.5" />
        </Button>
      ) : null}
      <Button
        variant="ghost"
        size="icon-xs"
        onClick={onToggleVisibility}
        className="text-muted-foreground hover:text-primary"
        aria-label={visible ? t("hideFromPdf") : t("showOnPdf")}
        title={visible ? t("hideFromPdf") : t("showOnPdf")}
      >
        {visible ? <EyeIcon className="size-3.5" /> : <EyeOffIcon className="size-3.5" />}
      </Button>
      <Button
        variant="ghost"
        size="icon-xs"
        onClick={onDuplicate}
        className="text-muted-foreground hover:text-primary"
        aria-label={t("duplicate")}
        title={t("duplicate")}
      >
        <CopyIcon className="size-3.5" />
      </Button>
      <Button
        variant="ghost"
        size="icon-xs"
        onClick={onRemove}
        className="text-muted-foreground hover:text-destructive"
        aria-label={t("remove")}
        title={t("remove")}
      >
        <TrashIcon className="size-3.5" />
      </Button>
    </div>
  );
}
