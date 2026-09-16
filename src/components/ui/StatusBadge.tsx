import clsx from "clsx";

export type StatusType = "success" | "warning" | "danger" | "info" | "default";

interface StatusBadgeProps {
  status: StatusType;
  label: string;
}

const statusStyles: Record<StatusType, string> = {
  success: "bg-green-100 text-green-800 border-green-200",
  warning: "bg-orange-100 text-orange-800 border-orange-200",
  danger: "bg-red-100 text-red-800 border-red-200",
  info: "bg-blue-100 text-blue-800 border-blue-200",
  default: "bg-gray-100 text-gray-800 border-gray-200",
};

export default function StatusBadge({ status, label }: StatusBadgeProps) {
  return (
    <span className={clsx(
      "px-2.5 py-1 rounded-full text-xs font-semibold border inline-flex items-center justify-center whitespace-nowrap",
      statusStyles[status]
    )}>
      {label}
    </span>
  );
}
