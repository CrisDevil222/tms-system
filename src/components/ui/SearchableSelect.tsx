"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import clsx from "clsx";

export interface SearchableOption {
  value: string;
  label: string;
}

function normalizeText(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

export default function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = "Chọn...",
  searchPlaceholder = "Tìm theo từ khóa bất kỳ...",
  emptyOptionLabel,
  className,
  disabled = false,
}: {
  options: SearchableOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyOptionLabel?: string;
  className?: string;
  disabled?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [isOpen]);

  const selectedLabel = useMemo(() => {
    if (!value) return "";
    return options.find((o) => o.value === value)?.label || value;
  }, [options, value]);

  const filteredOptions = useMemo(() => {
    const qRaw = query.trim().toLowerCase();
    if (!qRaw) return options;
    const qNorm = normalizeText(query);
    return options.filter((opt) => {
      const labelLow = opt.label.toLowerCase();
      const valLow = opt.value.toLowerCase();
      if (labelLow.includes(qRaw) || valLow.includes(qRaw)) return true;
      return normalizeText(opt.label).includes(qNorm) || normalizeText(opt.value).includes(qNorm);
    });
  }, [options, query]);

  return (
    <div ref={wrapperRef} className="relative w-full">
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={clsx(
          "w-full border rounded-md bg-white text-left flex items-center justify-between gap-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500",
          disabled && "bg-gray-100 text-gray-500 cursor-not-allowed",
          className || "h-8 px-2.5 py-1 text-sm"
        )}
      >
        <span className={clsx("truncate flex-1", !selectedLabel && "text-gray-500")}>
          {selectedLabel || placeholder}
        </span>
        {value && !disabled && (
          <span
            role="button"
            tabIndex={-1}
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
            }}
            className="text-gray-400 hover:text-gray-600 shrink-0"
            title="Xóa chọn"
          >
            <X className="w-3.5 h-3.5" />
          </span>
        )}
        <ChevronDown className="w-3.5 h-3.5 text-gray-400 shrink-0" />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-[80] overflow-hidden min-w-full sm:min-w-[240px]">
          <div className="p-1.5 border-b bg-gray-50 flex items-center gap-1.5">
            <Search className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setIsOpen(false);
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (filteredOptions.length > 0) {
                    onChange(filteredOptions[0].value);
                    setIsOpen(false);
                  }
                }
              }}
              placeholder={searchPlaceholder}
              className="w-full text-xs bg-transparent outline-none text-gray-800"
            />
          </div>

          <div className="max-h-60 overflow-y-auto py-1">
            {emptyOptionLabel && (
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setIsOpen(false);
                }}
                className={clsx(
                  "w-full text-left px-2.5 py-1.5 text-xs hover:bg-blue-50 transition-colors",
                  !value ? "bg-blue-50 text-blue-700 font-semibold" : "text-gray-600"
                )}
              >
                {emptyOptionLabel}
              </button>
            )}
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-2 text-xs text-gray-400 text-center">
                Không tìm thấy kết quả phù hợp
              </div>
            ) : (
              filteredOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  className={clsx(
                    "w-full text-left px-2.5 py-1.5 text-xs hover:bg-blue-50 transition-colors truncate",
                    opt.value === value ? "bg-blue-50 text-blue-700 font-semibold" : "text-gray-800"
                  )}
                  title={opt.label}
                >
                  {opt.label}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
