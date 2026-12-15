"use client";

import type React from "react";
import { useMemo } from "react";
import { useTranslations } from "next-intl";
import {
  Combobox,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxPopup,
} from "@/components/ui/combobox";

export interface PersonalStepState {
  fullName: string;
  email: string;
  phone: string;
  linkedin: string;
  website: string;
  industryValue: string;
  industrySearch: string;
  jobTitleValue: string;
  jobTitleSearch: string;
  jobTitleTyped: string;
  locationValue: string;
  locationSearch: string;
  locationTyped: string;
}

interface PersonalStepProps {
  state: PersonalStepState;
  onPatch: (patch: Partial<PersonalStepState>) => void;
  industries: string[];
  cities: string[];
  citiesLoaded: boolean;
  jobTitles: string[];
  titlesLoaded: boolean;
}

function filterItems(items: string[], query: string, limit = 200): string[] {
  if (!query) return items.slice(0, limit);
  const q = query.toLowerCase();
  return items.filter((item) => item.toLowerCase().includes(q)).slice(0, limit);
}

const INPUT_CLASS =
  "w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary";

function SearchableComboboxField({
  id,
  label,
  value,
  inputValue,
  placeholder,
  options,
  showEmpty,
  emptyLabel,
  listClassName,
  formatOption,
  onValueChange,
  onInputValueChange,
}: {
  id: string;
  label: string;
  value: string;
  inputValue: string;
  placeholder: string;
  options: string[];
  showEmpty: boolean;
  emptyLabel: string;
  listClassName?: string;
  formatOption?: (item: string) => string;
  onValueChange: (value: string) => void;
  onInputValueChange: (value: string) => void;
}): React.JSX.Element {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium mb-1">{label}</label>
      <Combobox
        value={value}
        onValueChange={(v) => { onValueChange(v ?? ""); }}
        inputValue={inputValue}
        onInputValueChange={onInputValueChange}
      >
        <ComboboxInput id={id} placeholder={placeholder} className="w-full" showTrigger />
        <ComboboxPopup className="w-[--anchor-width]">
          {options.length > 0 ? (
            <ComboboxList {...(listClassName !== undefined ? { className: listClassName } : {})}>
              {options.map((item) => (
                <ComboboxItem key={item} value={item}>
                  {formatOption ? formatOption(item) : item}
                </ComboboxItem>
              ))}
            </ComboboxList>
          ) : null}
          {options.length === 0 && showEmpty ? <ComboboxEmpty>{emptyLabel}</ComboboxEmpty> : null}
        </ComboboxPopup>
      </Combobox>
    </div>
  );
}

function ContactLinksFields({
  state,
  onPatch,
}: {
  state: PersonalStepState;
  onPatch: (patch: Partial<PersonalStepState>) => void;
}): React.JSX.Element {
  const t = useTranslations("onboarding");
  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2 sm:col-span-1">
          <label htmlFor="onboarding-email" className="block text-sm font-medium mb-1">{t("email")}</label>
          <input
            id="onboarding-email"
            value={state.email}
            onChange={(e) => { onPatch({ email: e.target.value }); }}
            type="email"
            placeholder={t("emailPlaceholder")}
            className={INPUT_CLASS}
          />
        </div>
        <div className="col-span-2 sm:col-span-1">
          <label htmlFor="onboarding-phone" className="block text-sm font-medium mb-1">{t("phone")}</label>
          <input
            id="onboarding-phone"
            value={state.phone}
            onChange={(e) => { onPatch({ phone: e.target.value }); }}
            type="tel"
            placeholder={t("phonePlaceholder")}
            className={INPUT_CLASS}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2 sm:col-span-1">
          <label htmlFor="onboarding-linkedin" className="block text-sm font-medium mb-1">{t("linkedin")}</label>
          <input
            id="onboarding-linkedin"
            value={state.linkedin}
            onChange={(e) => { onPatch({ linkedin: e.target.value }); }}
            type="url"
            placeholder={t("linkedinPlaceholder")}
            className={INPUT_CLASS}
          />
        </div>
        <div className="col-span-2 sm:col-span-1">
          <label htmlFor="onboarding-website" className="block text-sm font-medium mb-1">{t("website")}</label>
          <input
            id="onboarding-website"
            value={state.website}
            onChange={(e) => { onPatch({ website: e.target.value }); }}
            type="url"
            placeholder={t("websitePlaceholder")}
            className={INPUT_CLASS}
          />
        </div>
      </div>
    </>
  );
}

export function PersonalStep({
  state,
  onPatch,
  industries,
  cities,
  citiesLoaded,
  jobTitles,
  titlesLoaded,
}: PersonalStepProps): React.JSX.Element {
  const t = useTranslations("onboarding");
  const tInd = useTranslations("industries");

  const filteredCities = useMemo(() => {
    const query = state.locationSearch.trim();
    return query.length >= 2 ? filterItems(cities, query) : [];
  }, [state.locationSearch, cities]);

  const filteredJobTitles = useMemo(
    () => (state.jobTitleSearch ? filterItems(jobTitles, state.jobTitleSearch) : []),
    [state.jobTitleSearch, jobTitles],
  );

  const filteredIndustries = useMemo(
    () => (state.industrySearch ? filterItems(industries, state.industrySearch) : []),
    [state.industrySearch, industries],
  );

  return (
    <div className="t-page space-y-4" data-page-id="1">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2 sm:col-span-1">
          <label htmlFor="onboarding-full-name" className="block text-sm font-medium mb-1">{t("fullName")} *</label>
          <input
            id="onboarding-full-name"
            value={state.fullName}
            onChange={(e) => { onPatch({ fullName: e.target.value }); }}
            placeholder={t("fullNamePlaceholder")}
            className={INPUT_CLASS}
          />
        </div>
        <div className="col-span-2 sm:col-span-1">
          <SearchableComboboxField
            id="onboarding-job-title"
            label={t("jobTitle")}
            value={state.jobTitleValue}
            inputValue={state.jobTitleSearch || state.jobTitleTyped}
            placeholder={titlesLoaded ? t("jobTitlePlaceholder") : t("loading")}
            options={filteredJobTitles}
            showEmpty={Boolean(state.jobTitleSearch)}
            emptyLabel={t("noResults")}
            onValueChange={(v) => { onPatch({ jobTitleValue: v }); }}
            onInputValueChange={(v) => { onPatch({ jobTitleSearch: v, ...(v ? { jobTitleTyped: v } : {}) }); }}
          />
        </div>
      </div>

      <ContactLinksFields state={state} onPatch={onPatch} />

      <SearchableComboboxField
        id="onboarding-location"
        label={t("location")}
        value={state.locationValue}
        inputValue={state.locationSearch || state.locationTyped}
        placeholder={citiesLoaded ? t("locationPlaceholder") : t("loading")}
        options={filteredCities}
        showEmpty={state.locationSearch.length >= 2}
        emptyLabel={t("noResults")}
        listClassName="max-h-60"
        onValueChange={(v) => { onPatch({ locationValue: v }); }}
        onInputValueChange={(v) => { onPatch({ locationSearch: v, ...(v ? { locationTyped: v } : {}) }); }}
      />

      <div>
        <SearchableComboboxField
          id="onboarding-industry"
          label={t("industry")}
          value={state.industryValue}
          inputValue={state.industrySearch}
          placeholder={t("industryPlaceholder")}
          options={filteredIndustries}
          showEmpty={Boolean(state.industrySearch)}
          emptyLabel={t("noResults")}
          formatOption={(ind) => (ind === "Other" ? t("otherIndustry") : tInd(ind))}
          onValueChange={(v) => { onPatch({ industryValue: v }); }}
          onInputValueChange={(v) => { onPatch({ industrySearch: v }); }}
        />
        <p className="text-xs text-muted-foreground mt-1">{t("industryHint")}</p>
      </div>
    </div>
  );
}
