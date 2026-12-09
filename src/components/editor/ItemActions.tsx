"use client";

import type React from "react";
import { CopyIcon, EyeIcon, EyeOffIcon, TrashIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ItemActions({
  visible = true,
  onRemove,
  onDuplicate,
  onToggleVisibility,
  className,
}: {
  visible?: boolean;
  onRemove: (e: React.MouseEvent) => void;
  onDuplicate: (e: React.MouseEvent) => void;
  onToggleVisibility: (e: React.MouseEvent) => void;
  className?: string;
}): React.JSX.Element {
  return (
    <div className={cn("flex items-center gap-1", className)}>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onToggleVisibility}
        className="text-muted-foreground hover:text-primary"
        data-tooltip={visible ? "Hide from PDF" : "Show on PDF"}
      >
        {visible ? <EyeIcon className="size-4" /> : <EyeOffIcon className="size-4" />}
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onDuplicate}
        className="text-muted-foreground hover:text-primary"
        data-tooltip="Duplicate"
      >
        <CopyIcon className="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onRemove}
        className="text-muted-foreground hover:text-destructive"
        data-tooltip="Remove"
      >
        <TrashIcon className="size-4" />
      </Button>
    </div>
  );
}
