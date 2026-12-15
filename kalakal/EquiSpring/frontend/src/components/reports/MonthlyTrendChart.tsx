import React from "react";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  type ChartOptions,
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

interface MonthlyTrendChartProps {
  data: { month: string; issued: number; expired: number }[];
}

const MonthlyTrendChart: React.FC<MonthlyTrendChartProps> = ({ data }) => {
  const chartData = {
    labels: data.map((d) => d.month),
    datasets: [
      {
        label: "Issued",
        data: data.map((d) => d.issued),
        backgroundColor: "#1A56DB",
        borderRadius: 3,
        barPercentage: 0.4,
        categoryPercentage: 0.5,
      },
      {
        label: "Expired",
        data: data.map((d) => d.expired),
        backgroundColor: "#FCA5A5",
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
      legend: {
        position: "top",
        align: "end",
        labels: {
          boxWidth: 6,
          boxHeight: 6,
          usePointStyle: true,
          pointStyle: "circle",
          font: { size: 10 },
          padding: 8,
        },
      },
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
          Monthly Issuance Trend
        </h3>
      </div>
      <div className="flex-1 min-h-[180px] w-full relative">
        <Bar data={chartData} options={options} />
      </div>
    </div>
  );
};

export default MonthlyTrendChart;