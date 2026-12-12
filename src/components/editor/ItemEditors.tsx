"use client";

import type React from "react";
import type {
  DateRangeItem,
  ImageItem,
  LinkItem,
  RatingItem,
  SeparatorItem,
} from "@/types/resume";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { ItemActions } from "./ItemActions";
import { DatePickerPopover } from "./DatePickerPopover";
import { StringItemEditor, type BaseEditorProps } from "./StringItemEditor";

export { StringItemEditor };

export function DateRangeItemEditor({
  item,
  onUpdate,
  onRemove,
  onDuplicate,
  onToggleVisibility,
  onMoveUp,
  onMoveDown,
}: BaseEditorProps<DateRangeItem>): React.JSX.Element {
  return (
    <div
      className={cn(
        "space-y-2 p-2.5 rounded-lg border bg-card item-container transition-opacity",
        !item.visible && "opacity-50",
      )}
    >
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">Date Range</Label>
        <ItemActions
          visible={item.visible}
          onRemove={onRemove}
          onDuplicate={onDuplicate}
          onToggleVisibility={onToggleVisibility}
          onMoveUp={onMoveUp}
          onMoveDown={onMoveDown}
        />
      </div>

      <div className="flex items-end gap-2">
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Start</Label>
          <DatePickerPopover
            value={item.value.startDate}
            onChange={(v) => {
              onUpdate({ value: { ...item.value, startDate: v } });
            }}
          />
        </div>

        {item.value.endDate !== undefined ? (
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">End</Label>
            <DatePickerPopover
              value={item.value.endDate}
              onChange={(v) => {
                onUpdate({ value: { ...item.value, endDate: v } });
              }}
            />
          </div>
        ) : null}

        <Button
          type="button"
          variant={item.value.endDate === undefined ? "default" : "outline"}
          size="sm"
          onClick={() => {
            onUpdate({
              value: {
                ...item.value,
                endDate: item.value.endDate === undefined ? "" : undefined,
              },
            });
          }}
          className="mb-0.5 shrink-0"
        >
          Present
        </Button>
      </div>
    </div>
  );
}

export function LinkItemEditor({
  item,
  t,
  onUpdate,
  onRemove,
  onDuplicate,
  onToggleVisibility,
  onMoveUp,
  onMoveDown,
}: BaseEditorProps<LinkItem>): React.JSX.Element {
  return (
    <div
      className={cn(
        "space-y-2 p-2.5 rounded-lg border bg-card item-container transition-opacity",
        !item.visible && "opacity-50",
      )}
    >
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">Link</Label>
        <ItemActions
          visible={item.visible}
          onRemove={onRemove}
          onDuplicate={onDuplicate}
          onToggleVisibility={onToggleVisibility}
          onMoveUp={onMoveUp}
          onMoveDown={onMoveDown}
        />
      </div>

      <div className="space-y-2">
        <Input
          value={item.value.label}
          onChange={(e) => {
            onUpdate({ value: { ...item.value, label: e.target.value } });
          }}
          placeholder={t("placeholders.linkLabel")}
          size="sm"
        />
        <Input
          value={item.value.url}
          onChange={(e) => {
            onUpdate({ value: { ...item.value, url: e.target.value } });
          }}
          placeholder={t("placeholders.linkUrl")}
          size="sm"
        />
      </div>
    </div>
  );
}

export function RatingItemEditor({
  item,
  t,
  onUpdate,
  onRemove,
  onDuplicate,
  onToggleVisibility,
  onMoveUp,
  onMoveDown,
}: BaseEditorProps<RatingItem>): React.JSX.Element {
  return (
    <div
      className={cn(
        "space-y-2 p-2.5 rounded-lg border bg-card item-container transition-opacity",
        !item.visible && "opacity-50",
      )}
    >
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">Skill Rating</Label>
        <ItemActions
          visible={item.visible}
          onRemove={onRemove}
          onDuplicate={onDuplicate}
          onToggleVisibility={onToggleVisibility}
          onMoveUp={onMoveUp}
          onMoveDown={onMoveDown}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">Skill</Label>
          <Input
            value={item.value.label}
            onChange={(e) => {
              onUpdate({ value: { ...item.value, label: e.target.value } });
            }}
            placeholder={t("placeholders.skillLabel")}
            size="sm"
          />
        </div>

        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">Display</Label>
          <Select
            value={item.value.display}
            onValueChange={(value) => {
              if (value === "stars" || value === "bar" || value === "dots") {
                onUpdate({ value: { ...item.value, display: value } });
              }
            }}
          >
            <SelectTrigger size="sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="stars">Stars</SelectItem>
              <SelectItem value="bar">Progress Bar</SelectItem>
              <SelectItem value="dots">Dots</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">Score</Label>
          <Input
            type="number"
            min="0"
            max={item.value.max}
            value={item.value.score}
            onChange={(e) => {
              onUpdate({ value: { ...item.value, score: Number.parseInt(e.target.value, 10) || 0 } });
            }}
            size="sm"
          />
        </div>

        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">Max</Label>
          <Input
            type="number"
            min="1"
            value={item.value.max}
            onChange={(e) => {
              onUpdate({ value: { ...item.value, max: Number.parseInt(e.target.value, 10) || 5 } });
            }}
            size="sm"
          />
        </div>
      </div>
    </div>
  );
}

export function ImageItemEditor({
  item,
  t,
  onUpdate,
  onRemove,
  onDuplicate,
  onToggleVisibility,
  onMoveUp,
  onMoveDown,
}: BaseEditorProps<ImageItem>): React.JSX.Element {
  return (
    <div
      className={cn(
        "space-y-2 p-2.5 rounded-lg border bg-card item-container transition-opacity",
        !item.visible && "opacity-50",
      )}
    >
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">Image</Label>
        <ItemActions
          visible={item.visible}
          onRemove={onRemove}
          onDuplicate={onDuplicate}
          onToggleVisibility={onToggleVisibility}
          onMoveUp={onMoveUp}
          onMoveDown={onMoveDown}
        />
      </div>

      <div className="space-y-3">
        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">Image URL</Label>
          <Input
            value={item.value.url}
            onChange={(e) => {
              onUpdate({ value: { ...item.value, url: e.target.value } });
            }}
            placeholder={t("placeholders.linkUrl")}
            size="sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">Alt Text</Label>
            <Input
              value={item.value.alt ?? ""}
              onChange={(e) => {
                onUpdate({ value: { ...item.value, alt: e.target.value } });
              }}
              placeholder="Description"
              size="sm"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">Shape</Label>
            <Select
              value={item.value.shape ?? "square"}
              onValueChange={(value) => {
                if (value === "circle" || value === "square") {
                  onUpdate({ value: { ...item.value, shape: value } });
                }
              }}
            >
              <SelectTrigger size="sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="square">Square</SelectItem>
                <SelectItem value="circle">Circle</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SeparatorItemEditor({
  item,
  onRemove,
  onDuplicate,
  onToggleVisibility,
  onMoveUp,
  onMoveDown,
}: BaseEditorProps<SeparatorItem>): React.JSX.Element {
  return (
    <div
      className={cn(
        "flex items-center justify-between p-3 rounded-lg border bg-card item-container transition-opacity",
        !item.visible && "opacity-50",
      )}
    >
      <div className="flex-1">
        <div className="h-px bg-border w-full" />
      </div>
      <ItemActions
        visible={item.visible}
        onRemove={onRemove}
        onDuplicate={onDuplicate}
        onToggleVisibility={onToggleVisibility}
        onMoveUp={onMoveUp}
        onMoveDown={onMoveDown}
        className="ml-3"
      />
    </div>
  );
}
