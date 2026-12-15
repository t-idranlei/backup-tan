import React from "react";
import { IdCard, UserCheck, AlertCircle, TrendingUp } from "lucide-react";

interface ReportMetricsProps {
  totalIDs: number;
  activeIDs: number;
  expiredIDs: number;
  averageIssuance: number;
}

const ReportMetrics: React.FC<ReportMetricsProps> = ({
  totalIDs,
  activeIDs,
  expiredIDs,
  averageIssuance,
}) => {
  const metrics = [
    {
      label: "Total IDs Issued",
      value: totalIDs,
      icon: IdCard,
      color: "blue",
      trend: "+12% vs last period",
    },
    {
      label: "Active IDs",
      value: activeIDs,
      icon: UserCheck,
      color: "green",
      trend: "+8% vs last period",
    },
    {
      label: "Expired IDs",
      value: expiredIDs,
      icon: AlertCircle,
      color: "red",
      trend: "+3% vs last period",
    },
    {
      label: "Avg. Issuance / Day",
      value: averageIssuance,
      icon: TrendingUp,
      color: "yellow",
      trend: "+0.2 vs last period",
    },
  ];

  const getColorClasses = (color: string) => {
    const colors: Record<string, { bg: string; text: string }> = {
      blue: { bg: "bg-blue-50", text: "text-blue-600" },
      green: { bg: "bg-green-50", text: "text-green-600" },
      red: { bg: "bg-red-50", text: "text-red-600" },
      yellow: { bg: "bg-yellow-50", text: "text-yellow-600" },
    };
    return colors[color] || colors.blue;
  };

  return (
    <div className="grid grid-cols-4 gap-2">
      {metrics.map((metric, idx) => {
        const Icon = metric.icon;
        const colors = getColorClasses(metric.color);
        return (
          <div
            key={idx}
            className="bg-white rounded-xl border border-gray-200 p-3 shadow-sm"
          >
            <div className="flex items-start justify-between mb-1.5">
              <p className="text-[10px] font-medium text-gray-500">
                {metric.label}
              </p>
              <div className={`p-1 rounded ${colors.bg}`}>
                <Icon className={`w-3 h-3 ${colors.text}`} strokeWidth={2} />
              </div>
            </div>
            <p className="text-lg font-semibold text-gray-800 mb-0.5">
              {metric.value}
            </p>
            <p className="text-[9px] text-gray-400">{metric.trend}</p>
          </div>
        );
      })}
    </div>
  );
};

export default ReportMetrics;