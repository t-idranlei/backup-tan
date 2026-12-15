import React from "react";
import { Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  type ChartOptions,
} from "chart.js";

ChartJS.register(ArcElement, Tooltip, Legend);

interface StatusBreakdownChartProps {
  data: {
    active: number;
    expired: number;
    pending: number;
    printed: number;
    total: number;
  };
}

const StatusBreakdownChart: React.FC<StatusBreakdownChartProps> = ({ data }) => {
  const chartData = {
    labels: ["Active", "Expired", "Pending", "Printed"],
    datasets: [
      {
        data: [data.active, data.expired, data.pending, data.printed],
        backgroundColor: ["#1A56DB", "#EF4444", "#F59E0B", "#22C55E"],
        borderWidth: 0,
        cutout: "72%",
      },
    ],
  };

  const options: ChartOptions<"doughnut"> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "white",
        titleColor: "#1E293B",
        bodyColor: "#64748B",
        borderColor: "#E2E8F0",
        borderWidth: 1,
        padding: 8,
        titleFont: { size: 11 },
        bodyFont: { size: 10 },
      },
    },
  };

  const items = [
    { label: "Active", value: data.active, color: "bg-primary" },
    { label: "Expired", value: data.expired, color: "bg-red-500" },
    { label: "Pending", value: data.pending, color: "bg-yellow-500" },
    { label: "Printed", value: data.printed, color: "bg-green-500" },
  ];

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-3 shadow-sm overflow-hidden flex flex-col h-full">
      <h3 className="text-xs font-semibold text-gray-700 mb-2 flex-shrink-0">
        Status Breakdown
      </h3>

      <div className="flex-1 flex items-center justify-center min-h-[140px]">
        <div
          className="relative"
          style={{ width: 130, height: 130 }}
        >
          <Doughnut
            data={chartData}
            options={options}
            width={130}
            height={130}
          />
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <p className="text-lg font-bold text-gray-800">{data.total}</p>
            <p className="text-[8px] text-gray-400">TOTAL</p>
          </div>
        </div>
      </div>

      <div className="mt-2 space-y-0.5 flex-shrink-0">
        {items.map((item, idx) => (
          <div key={idx} className="flex items-center justify-between text-[10px]">
            <div className="flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${item.color}`}></span>
              <span className="text-gray-600">{item.label}</span>
            </div>
            <span className="font-semibold text-gray-800">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StatusBreakdownChart;