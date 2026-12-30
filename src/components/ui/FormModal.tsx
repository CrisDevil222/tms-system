"use client";

import { X } from "lucide-react";
import { useEffect } from "react";

interface FormModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  width?: "sm" | "md" | "lg" | "xl" | "full";
}

export default function FormModal({
  isOpen,
  onClose,
  title,
  children,
  width = "lg",
}: FormModalProps) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const widthClass = {
    sm: "max-w-md",
    md: "max-w-2xl",
    lg: "max-w-4xl",
    xl: "max-w-6xl",
    full: "max-w-[95vw]",
  }[width];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className={`relative bg-white rounded-t-2xl sm:rounded-xl shadow-2xl w-full ${widthClass} max-h-[96dvh] sm:max-h-[90vh] h-[96dvh] sm:h-auto flex flex-col overflow-hidden pb-safe`}>
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b shrink-0">
          <h2 className="text-base sm:text-lg font-bold text-slate-800 truncate pr-2">{title}</h2>
          <button 
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="w-10 h-10 sm:w-auto sm:h-auto sm:p-1.5 flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        {/* Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain relative">
          {children}
        </div>
      </div>
    </div>
  );
}
