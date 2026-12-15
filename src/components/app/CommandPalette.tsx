"use client";

import type * as React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CommandItem {
  id: string;
  label: string;
  group: string;
  shortcut?: string;
  keywords?: string;
  icon: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: CommandItem[];
  placeholder?: string;
}

function CommandList({
  items,
  selectedIndex,
  onHover,
  onSelect,
}: {
  items: CommandItem[];
  selectedIndex: number;
  onHover: (idx: number) => void;
  onSelect: (item: CommandItem) => void;
}): React.JSX.Element {
  const t = useTranslations("dashboard.commands");
  if (items.length === 0) {
    return <p className="py-8 text-center text-xs text-muted-foreground">{t("empty")}</p>;
  }
  return (
    <>
      {items.map((item, idx) => {
        const Icon = item.icon;
        const isSelected = idx === selectedIndex;
        return (
          <button
            key={item.id}
            type="button"
            onMouseEnter={() => { onHover(idx); }}
            onClick={() => { onSelect(item); }}
            className={cn(
              "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm",
              isSelected ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Icon className={cn("size-4 shrink-0", isSelected ? "text-primary" : "opacity-75")} />
              <span className="truncate font-medium">{item.label}</span>
              <span className="text-[11px] text-muted-foreground/70">{item.group}</span>
            </span>
            {item.shortcut ? (
              <kbd className="shrink-0 rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                {item.shortcut}
              </kbd>
            ) : null}
          </button>
        );
      })}
    </>
  );
}

function CommandPaletteDialog({
  items,
  placeholder,
  onClose,
}: {
  items: CommandItem[];
  placeholder: string;
  onClose: () => void;
}): React.JSX.Element {
  const t = useTranslations("dashboard.commands");
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.keywords?.toLowerCase().includes(q) ?? false),
    );
  }, [items, query]);

  const clampedIndex = Math.min(selectedIndex, Math.max(0, filtered.length - 1));
  const runSelected = (item: CommandItem | undefined): void => {
    if (!item) return;
    onClose();
    item.onSelect();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSelectedIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setSelectedIndex((prev) => (filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      runSelected(filtered[clampedIndex]);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-[14vh]"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label={t("paletteAria")}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
        <div className="flex items-center gap-2.5 border-b border-border px-3.5 py-2.5 focus-within:ring-2 focus-within:ring-ring focus-within:ring-inset">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            ref={inputRef}
            type="text"
            aria-label={placeholder}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSelectedIndex(0); }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
          />
          <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            {t("esc")}
          </kbd>
        </div>
        <div className="max-h-72 overflow-y-auto p-1.5">
          <CommandList items={filtered} selectedIndex={clampedIndex} onHover={setSelectedIndex} onSelect={runSelected} />
        </div>
      </div>
    </div>
  );
}

export function CommandPalette({
  open,
  onOpenChange,
  items,
  placeholder,
}: CommandPaletteProps): React.JSX.Element | null {
  const t = useTranslations("dashboard.commands");
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenChange(!open);
      } else if (event.key === "Escape" && open) {
        event.preventDefault();
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => { window.removeEventListener("keydown", onKeyDown); };
  }, [open, onOpenChange]);

  if (!open) return null;
  return (
    <CommandPaletteDialog
      items={items}
      placeholder={placeholder ?? t("placeholder")}
      onClose={() => { onOpenChange(false); }}
    />
  );
}
