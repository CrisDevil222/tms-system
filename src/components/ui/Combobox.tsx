"use client";

import { useState, useEffect, useRef } from "react";
import { Check, ChevronsUpDown, Loader2, X } from "lucide-react";
import clsx from "clsx";

interface ComboboxProps {
  value: string;
  displayValue?: string;
  onChange: (value: string, item?: any) => void;
  onSearch: (searchTerm: string) => Promise<any[]>;
  renderItem: (item: any) => string;
  keyExtractor: (item: any) => string;
  placeholder?: string;
  disabled?: boolean;
}

export default function Combobox({
  value,
  displayValue,
  onChange,
  onSearch,
  renderItem,
  keyExtractor,
  placeholder = "Chọn...",
  disabled = false
}: ComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [options, setOptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedLabel, setSelectedLabel] = useState("");
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Debounce search
  useEffect(() => {
    if (!isOpen) return;

    const timeoutId = setTimeout(async () => {
      setLoading(true);
      try {
        const results = await onSearch(searchTerm);
        setOptions(results || []);
      } catch (error) {
        console.error("Lỗi khi fetch dữ liệu Combobox", error);
      } finally {
        setLoading(false);
      }
    }, 400); // 400ms debounce

    return () => clearTimeout(timeoutId);
  }, [searchTerm, isOpen]); // DO NOT put onSearch here unless wrapped in useCallback from parent

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Sync selectedLabel when value or displayValue changes from outside
  useEffect(() => {
    if (!value) {
      setSelectedLabel("");
    } else if (displayValue) {
      setSelectedLabel(displayValue);
    } else {
      setSelectedLabel("");
    }
  }, [value, displayValue]);
  
  const handleSelect = (item: any) => {
    const itemKey = keyExtractor(item);
    if (itemKey === value) {
      onChange("", null);
      setSelectedLabel("");
    } else {
      onChange(itemKey, item);
      setSelectedLabel(renderItem(item));
    }
    setIsOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange("", null);
    setSelectedLabel("");
    setSearchTerm("");
  };

  return (
    <div ref={wrapperRef} className="relative w-full">
      <div 
        className={clsx(
          "flex items-center justify-between w-full px-3 py-2 bg-white border rounded-lg shadow-sm cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-primary-500",
          disabled ? "opacity-50 cursor-not-allowed bg-gray-50" : "hover:border-gray-400"
        )}
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        <span className={clsx("truncate flex-1", !value && "text-gray-400")}>
          {value ? selectedLabel || displayValue || value : placeholder}
        </span>
        <div className="flex items-center gap-1">
          {value && !disabled && (
            <X 
              className="w-4 h-4 text-gray-400 hover:text-gray-600 cursor-pointer" 
              onClick={handleClear} 
            />
          )}
          <ChevronsUpDown className="w-4 h-4 text-gray-400" />
        </div>
      </div>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-60 overflow-y-auto">
          <div className="sticky top-0 bg-white p-2 border-b">
            <input 
              type="text"
              className="w-full px-3 py-2 border rounded-md outline-none focus:ring-2 focus:ring-primary-500 text-sm"
              placeholder="Tìm kiếm..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onClick={(e) => e.stopPropagation()}
            />
          </div>
          
          <div className="p-1">
            {loading ? (
              <div className="flex items-center justify-center py-4 text-gray-500">
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                <span className="text-sm">Đang tìm kiếm...</span>
              </div>
            ) : options.length === 0 ? (
              <div className="py-4 text-center text-sm text-gray-500">
                Không tìm thấy kết quả.
              </div>
            ) : (
              options.map((item, idx) => {
                const itemKey = keyExtractor(item);
                const isSelected = itemKey === value;
                return (
                  <div
                    key={itemKey || idx}
                    className={clsx(
                      "flex items-center px-3 py-2 cursor-pointer rounded-md text-sm transition-colors",
                      isSelected ? "bg-primary-50 text-primary-700 font-medium" : "hover:bg-gray-100"
                    )}
                    onClick={() => handleSelect(item)}
                  >
                    <Check className={clsx("w-4 h-4 mr-2", isSelected ? "opacity-100" : "opacity-0")} />
                    <span className="truncate">{renderItem(item)}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
