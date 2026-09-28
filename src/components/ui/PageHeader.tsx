import Link from "next/link";
import { ChevronRight } from "lucide-react";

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
  return (
    <div className="bg-white border-b px-6 py-4 flex items-center justify-between shadow-sm sticky top-0 z-20">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 tracking-tight uppercase">{title}</h1>
        
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav className="flex items-center text-sm text-gray-500 mt-1 uppercase">
            {breadcrumbs.map((item, index) => (
              <div key={index} className="flex items-center">
                {index > 0 && <ChevronRight className="w-4 h-4 mx-1 text-gray-400" />}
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
        <div className="flex items-center gap-3">
          {children}
        </div>
      )}
    </div>
  );
}

