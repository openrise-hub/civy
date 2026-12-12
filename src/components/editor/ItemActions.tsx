"use client";

import type React from "react";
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
  return (
    <div className={cn("flex items-center gap-0.5", className)}>
      {onMoveUp ? (
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={onMoveUp}
          className="text-muted-foreground hover:text-foreground"
          aria-label="Move item up"
          title="Move up"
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
          aria-label="Move item down"
          title="Move down"
        >
          <ArrowDownIcon className="size-3.5" />
        </Button>
      ) : null}
      <Button
        variant="ghost"
        size="icon-xs"
        onClick={onToggleVisibility}
        className="text-muted-foreground hover:text-primary"
        aria-label={visible ? "Hide from PDF" : "Show on PDF"}
        title={visible ? "Hide from PDF" : "Show on PDF"}
      >
        {visible ? <EyeIcon className="size-3.5" /> : <EyeOffIcon className="size-3.5" />}
      </Button>
      <Button
        variant="ghost"
        size="icon-xs"
        onClick={onDuplicate}
        className="text-muted-foreground hover:text-primary"
        aria-label="Duplicate"
        title="Duplicate"
      >
        <CopyIcon className="size-3.5" />
      </Button>
      <Button
        variant="ghost"
        size="icon-xs"
        onClick={onRemove}
        className="text-muted-foreground hover:text-destructive"
        aria-label="Remove"
        title="Remove"
      >
        <TrashIcon className="size-3.5" />
      </Button>
    </div>
  );
}
