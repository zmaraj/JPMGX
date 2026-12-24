"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  INDUSTRY_CATALOGUE,
  INDUSTRY_GROUPS,
  searchIndustries,
  type CatalogueIndustry,
} from "@/lib/industryCatalogue";

/**
 * Searchable industry combobox, directive V3.0 section 8.
 *
 * Visible immediately as a primary part of the request form, searchable by name and
 * by the terms a client actually uses, grouped, and fully keyboard navigable:
 * arrows move, Enter selects, Escape closes, Home and End jump. Options are grouped
 * under their sector headings and the list scrolls rather than clipping.
 */
export function IndustrySelect({
  value,
  onChange,
  describedBy,
}: {
  value: string | null;
  onChange: (id: string | null) => void;
  describedBy?: string;
}) {
  const baseId = useId();
  const listboxId = `${baseId}-listbox`;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selected = useMemo(
    () => INDUSTRY_CATALOGUE.find((i) => i.id === value) ?? null,
    [value],
  );

  const matches = useMemo(() => searchIndustries(query), [query]);

  /** Matches in catalogue-group order, so the listing reads as sectors. */
  const grouped = useMemo(() => {
    const seen = new Set(matches.map((m) => m.id));
    return INDUSTRY_GROUPS.map((group) => ({
      group,
      items: INDUSTRY_CATALOGUE.filter((i) => i.group === group && seen.has(i.id)),
    })).filter((g) => g.items.length > 0);
  }, [matches]);

  /** Flattened, in the order shown, so arrow keys follow what the eye follows. */
  const flat = useMemo(() => grouped.flatMap((g) => g.items), [grouped]);

  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, []);

  // Keep the highlighted option in view as the arrows move through a long list.
  useEffect(() => {
    if (!open) return;
    const node = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    node?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  function choose(industry: CatalogueIndustry) {
    onChange(industry.id);
    setQuery("");
    setOpen(false);
    inputRef.current?.focus();
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!open && (e.key === "ArrowDown" || e.key === "Enter")) {
      setOpen(true);
      e.preventDefault();
      return;
    }
    if (!open) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(flat.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(flat.length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const pick = flat[active];
      if (pick) choose(pick);
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={open && flat[active] ? `${baseId}-opt-${flat[active].id}` : undefined}
          aria-describedby={describedBy}
          placeholder={selected ? selected.name : "Search 42 industries, or browse the list"}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className={`pr-20 ${selected && !query ? "placeholder:text-navy placeholder:opacity-100" : ""}`}
        />
        <div className="absolute inset-y-0 right-2 flex items-center gap-1">
          {selected && (
            <button
              type="button"
              onClick={() => {
                onChange(null);
                setQuery("");
                inputRef.current?.focus();
              }}
              aria-label="Clear the selected industry"
              className="flex h-8 w-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-pale hover:text-navy"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setOpen((o) => !o);
              inputRef.current?.focus();
            }}
            aria-label={open ? "Close the industry list" : "Open the industry list"}
            tabIndex={-1}
            className="flex h-8 w-8 items-center justify-center rounded-md text-navy transition-colors hover:bg-pale"
          >
            <svg
              width="14"
              height="9"
              viewBox="0 0 14 9"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
              className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
            >
              <path d="M1 1.5l6 6 6-6" />
            </svg>
          </button>
        </div>
      </div>

      {selected && (
        <p className="mt-2 text-[14px] text-navy">
          Selected: <span className="font-medium">{selected.name}</span>
        </p>
      )}

      {open && (
        <ul
          ref={listRef}
          id={listboxId}
          role="listbox"
          aria-label="Industries"
          className="absolute z-40 mt-1.5 max-h-80 w-full overflow-y-auto overscroll-contain rounded-lg border border-rule-strong bg-white py-1 shadow-[0_10px_24px_-14px_rgba(16,36,58,0.35)]"
        >
          {grouped.length === 0 && (
            <li className="px-4 py-3 text-[14px] text-muted">
              Nothing matches that. Try a different term, or choose{" "}
              <button
                type="button"
                className="font-medium text-navy underline decoration-brand decoration-2 underline-offset-2"
                onClick={() => {
                  const other = INDUSTRY_CATALOGUE.find((i) => i.id === "other-custom");
                  if (other) choose(other);
                }}
              >
                Other / Custom Engineering Problem
              </button>
              .
            </li>
          )}
          {grouped.map(({ group, items }) => (
            <li key={group} role="presentation">
              <p
                role="presentation"
                className="px-4 pb-1 pt-2.5 text-[11px] font-semibold tracking-wide text-steel"
              >
                {group}
              </p>
              <ul role="presentation">
                {items.map((industry) => {
                  const index = flat.indexOf(industry);
                  const isActive = index === active;
                  const isSelected = industry.id === value;
                  return (
                    <li
                      key={industry.id}
                      id={`${baseId}-opt-${industry.id}`}
                      role="option"
                      aria-selected={isSelected}
                      data-index={index}
                      onMouseEnter={() => setActive(index)}
                      onClick={() => choose(industry)}
                      className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-2 text-[15px] ${
                        isActive ? "bg-pale" : ""
                      } ${isSelected ? "font-medium text-navy" : "text-body"}`}
                    >
                      <span>{industry.name}</span>
                      {industry.domainIds.length === 0 && (
                        <span className="shrink-0 text-[11px] text-faint">custom assessment</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
