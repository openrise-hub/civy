"use client";

import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  DndContext,
  type Announcements,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { GripVertical } from "lucide-react";
import { useResumeStore } from "@/stores/useResumeStore";
import { useIsMounted } from "@/hooks/useIsMounted";
import type { Section } from "@/types/resume";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toastManager } from "@/components/ui/toast";
import { SectionEditor } from "@/components/editor/SectionEditor";
import { SortableSectionCard } from "./SortableSectionCard";

function restoreFocusAfterSectionRemoval(target: HTMLElement): void {
  const container = target.closest(".section-container");
  if (!container) return;

  const sibling = container.nextElementSibling ?? container.previousElementSibling;
  if (sibling) {
    const focusable = sibling.querySelector<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    if (focusable) setTimeout(() => { focusable.focus(); }, 0);
    return;
  }

  const addSectionBtn = document.querySelector<HTMLElement>(".add-section-btn");
  if (addSectionBtn) setTimeout(() => { addSectionBtn.focus(); }, 0);
}

function buildDragAnnouncements(
  sections: Section[],
  tA11y: ReturnType<typeof useTranslations>,
  untitledLabel: string,
): Announcements {
  const findTitle = (id: string | number): string => {
    const matched = sections.find((s) => s.id === id)?.title;
    return matched && matched.length > 0 ? matched : untitledLabel;
  };
  return {
    onDragStart({ active }) {
      return tA11y("dragStart", { title: findTitle(active.id) });
    },
    onDragOver({ active, over }) {
      if (!over) return undefined;
      const overIndex = sections.findIndex((s) => s.id === over.id);
      return tA11y("dragMove", { title: findTitle(active.id), position: overIndex + 1, total: sections.length });
    },
    onDragEnd({ active, over }) {
      if (!over) return tA11y("dragCancel");
      const overIndex = sections.findIndex((s) => s.id === over.id);
      return tA11y("dragDrop", { title: findTitle(active.id), position: overIndex + 1 });
    },
    onDragCancel() {
      return tA11y("dragCancel");
    },
  };
}

function scrollAndFocusSection(sectionId: string): void {
  requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>(`[data-editor-section="${sectionId}"]`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    const firstInput = el.querySelector<HTMLElement>("input, textarea");
    firstInput?.focus({ preventScroll: true });
  });
}

function StaticSectionFallback({ sections }: { sections: Section[] }): React.JSX.Element {
  return (
    <div className="space-y-3">
      {sections.map((section) => (
        <Card key={section.id}>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div className="text-muted-foreground p-1">
                <GripVertical className="size-4" />
              </div>
              <Input
                value={section.title}
                readOnly
                className="text-base font-semibold border-none bg-transparent px-0"
              />
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <SectionEditor section={section} />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function useSectionExpansion() {
  const lastAddedSectionId = useResumeStore((state) => state.lastAddedSectionId);
  const clearLastAddedSection = useResumeStore((state) => state.clearLastAddedSection);
  const focusRequest = useResumeStore((state) => state.focusRequest);

  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [seenAddedId, setSeenAddedId] = useState<string | null>(null);
  const [seenFocusNonce, setSeenFocusNonce] = useState<number>(0);

  if (lastAddedSectionId && lastAddedSectionId !== seenAddedId) {
    setSeenAddedId(lastAddedSectionId);
    setExpandedIds((prev) => new Set(prev).add(lastAddedSectionId));
  }

  if (focusRequest && focusRequest.target !== "personal" && focusRequest.nonce !== seenFocusNonce) {
    setSeenFocusNonce(focusRequest.nonce);
    setExpandedIds((prev) => new Set(prev).add(focusRequest.target));
  }

  useEffect(() => {
    if (!lastAddedSectionId) return;
    scrollAndFocusSection(lastAddedSectionId);
    clearLastAddedSection();
  }, [lastAddedSectionId, clearLastAddedSection]);

  useEffect(() => {
    if (!focusRequest || focusRequest.target === "personal") return;
    scrollAndFocusSection(focusRequest.target);
  }, [focusRequest]);

  const toggleExpand = (id: string): void => {
    const willExpand = !expandedIds.has(id);
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    queueMicrotask(() => {
      useResumeStore.getState().setActiveSectionId(willExpand ? id : null);
    });
  };

  return { expandedIds, toggleExpand };
}

export function SectionManager({
  onOpenSectionLibrary,
}: {
  onOpenSectionLibrary?: ((section: Section) => void) | undefined;
} = {}): React.JSX.Element {
  const isMounted = useIsMounted();
  const sections = useResumeStore((state) => state.resume.sections);
  const removeSection = useResumeStore((state) => state.removeSection);
  const updateSection = useResumeStore((state) => state.updateSection);
  const reorderSections = useResumeStore((state) => state.reorderSections);
  const setActiveSectionId = useResumeStore((state) => state.setActiveSectionId);
  const tEditor = useTranslations("editor");
  const tDashboard = useTranslations("dashboard");
  const tA11y = useTranslations("editor.a11y");
  const { expandedIds, toggleExpand } = useSectionExpansion();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const untitledLabel = tDashboard("untitled");
  const announcements = useMemo(
    () => buildDragAnnouncements(sections, tA11y, untitledLabel),
    [sections, tA11y, untitledLabel],
  );

  const handleDragEnd = (event: DragEndEvent): void => {
    const { active, over } = event;
    if (over?.id && active.id !== over.id) reorderSections(String(active.id), String(over.id));
  };

  const handleRemoveSection = (sectionId: string, e: React.MouseEvent): void => {
    if (e.currentTarget instanceof HTMLElement) restoreFocusAfterSectionRemoval(e.currentTarget);
    removeSection(sectionId);
    toastManager.add({
      type: "info",
      title: tEditor("formEditor.sectionRemoved"),
      actionProps: { children: tEditor("formEditor.undo"), onClick: () => { useResumeStore.getState().undo(); } },
    });
  };

  if (!isMounted) return <StaticSectionFallback sections={sections} />;

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd} accessibility={{ announcements }}>
      <SortableContext items={sections.map((section) => ({ id: section.id }))} strategy={verticalListSortingStrategy}>
        <div className="space-y-3">
          {sections.map((section) => (
            <div key={section.id} data-editor-section={section.id}>
              <SortableSectionCard
                section={section}
                t={tEditor}
                isExpanded={expandedIds.has(section.id)}
                onToggleExpand={() => { toggleExpand(section.id); }}
                onUpdateTitle={(id, title) => { updateSection(id, { title }); }}
                onToggleVisibility={(id) => {
                  const target = sections.find((s) => s.id === id);
                  if (target) updateSection(id, { visible: !target.visible });
                }}
                onRemove={handleRemoveSection}
                onFocus={(id) => { setActiveSectionId(id); }}
                onImportFromLibrary={onOpenSectionLibrary}
              />
            </div>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
