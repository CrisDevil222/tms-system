"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { usePermissions } from "@/hooks/usePermissions";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface PageHeaderProps {
  title: string | React.ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  children?: React.ReactNode;
}

export default function PageHeader({ title, breadcrumbs, children }: PageHeaderProps) {
  const { canAccessOverview } = usePermissions();
  const visibleBreadcrumbs = breadcrumbs?.filter(
    (item) => canAccessOverview || item.href !== "/"
  );

  return (
    <div className="bg-white border-b px-3 py-2.5 sm:px-6 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 shadow-sm sticky top-0 z-20">
      <div className="min-w-0">
        <h1 className="text-base sm:text-2xl font-bold text-gray-800 tracking-tight uppercase truncate">{title}</h1>
        
        {visibleBreadcrumbs && visibleBreadcrumbs.length > 0 && (
          <nav className="flex items-center text-[11px] sm:text-sm text-gray-500 mt-0.5 sm:mt-1 uppercase overflow-x-auto hide-x-scrollbar whitespace-nowrap">
            {visibleBreadcrumbs.map((item, index) => (
              <div key={index} className="flex items-center shrink-0">
                {index > 0 && <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 mx-1 text-gray-400" />}
                {item.href ? (
                  <Link href={item.href} className="hover:text-primary-600 hover:underline">
                    {item.label}
                  </Link>
                ) : (
                  <span className="text-gray-700 font-medium">{item.label}</span>
                )}
              </div>
            ))}
          </nav>
        )}
      </div>
      
      {children && (
        <div className="flex items-center flex-wrap gap-2 sm:gap-3 shrink-0">
          {children}
        </div>
      )}
    </div>
  );
}

