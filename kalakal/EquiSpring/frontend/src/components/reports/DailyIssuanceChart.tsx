import React from "react";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  type ChartOptions,
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

interface DailyIssuanceChartProps {
  data: { date: string; day: string; count: number }[];
}

const DailyIssuanceChart: React.FC<DailyIssuanceChartProps> = ({ data }) => {
  const totalThisWeek = data.reduce((sum, d) => sum + d.count, 0);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
    });
  };

  const dateRange =
    data.length > 0
      ? `${formatDate(data[0].date)} – ${formatDate(data[data.length - 1].date)}`
      : "No data";

  const chartData = {
    labels: data.map((d) => d.day),
    datasets: [
      {
        data: data.map((d) => d.count),
        backgroundColor: data.map((_, idx) =>
          idx === data.length - 1 ? "#1A56DB" : "#93C5FD"
        ),
        borderRadius: 3,
        barPercentage: 0.4,
        categoryPercentage: 0.5,
      },
    ],
  };

  const options: ChartOptions<"bar"> = {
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
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: "rgba(0,0,0,0.04)" },
        ticks: { font: { size: 9 }, color: "#94A3B8", padding: 4 },
        border: { display: false },
      },
      x: {
        grid: { display: false },
        ticks: { font: { size: 9 }, color: "#94A3B8", padding: 4 },
        border: { display: false },
      },
    },
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-3 shadow-sm overflow-hidden flex flex-col h-full">
      <div className="flex items-center justify-between mb-2 flex-shrink-0">
        <h3 className="text-xs font-semibold text-gray-700">
          Daily Issuance
        </h3>
        <span className="text-[9px] text-gray-400">{dateRange}</span>
      </div>
      <div className="flex-1 min-h-[140px] w-full relative">
        {data.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-xs text-gray-400">No data</p>
          </div>
        ) : (
          <Bar data={chartData} options={options} />
        )}
      </div>
      <div className="mt-2 flex items-center justify-between flex-shrink-0">
        <div>
          <p className="text-base font-bold text-gray-800">{totalThisWeek}</p>
          <p className="text-[9px] text-gray-400">IDs this week</p>
        </div>
      </div>
    </div>
  );
};

export default DailyIssuanceChart;