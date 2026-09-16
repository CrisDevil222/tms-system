import Link from "next/link";
import { LucideIcon } from "lucide-react";
import clsx from "clsx";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  link?: string;
  trend?: {
    value: number;
    isUp: boolean;
  };
}

export default function StatCard({ title, value, icon: Icon, link, trend }: StatCardProps) {
  const content = (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex items-start justify-between hover:shadow-md transition-shadow group">
      <div>
        <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
        <h3 className="text-3xl font-bold text-gray-900">{value}</h3>
        
        {trend && (
          <div className="mt-2 flex items-center text-sm">
            <span className={clsx("font-medium", trend.isUp ? "text-green-600" : "text-red-600")}>
              {trend.isUp ? "↑" : "↓"} {trend.value}%
            </span>
            <span className="text-gray-400 ml-2">so với tháng trước</span>
          </div>
        )}
      </div>
      
      <div className={clsx(
        "p-3 rounded-lg flex items-center justify-center transition-colors",
        link ? "bg-primary-50 text-primary-600 group-hover:bg-primary-100 group-hover:text-primary-700" : "bg-gray-50 text-gray-400"
      )}>
        <Icon className="w-6 h-6" />
      </div>
    </div>
  );

  if (link) {
    return <Link href={link} className="block">{content}</Link>;
  }

  return content;
}
