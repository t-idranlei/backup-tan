import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Clock,
  Printer,
  Archive,
  TrendingUp,
  TrendingDown,
  ArrowRight,
} from "lucide-react";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { getEmployees } from "../api/employees";
import { type Employee } from "../api/employees";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
);

interface DashboardStats {
  total: number;
  pending: number;
  printed: number;
  archived: number;
}

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats>({
    total: 0,
    pending: 0,
    printed: 0,
    archived: 0,
  });
  const [recentSubmissions, setRecentSubmissions] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [dailyData, setDailyData] = useState({
    labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    values: [0, 0, 0, 0, 0, 0, 0],
  });

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const response = await getEmployees({ limit: 1000 });
      const employees = response.data.employees || [];

      const total = employees.length;
      const pending = employees.filter(
        (e: Employee) => e.status === "pending",
      ).length;
      const printed = employees.filter(
        (e: Employee) => e.status === "printed",
      ).length;
      const archived = employees.filter(
        (e: Employee) => e.status === "archived",
      ).length;

      setStats({ total, pending, printed, archived });

      const sorted = [...employees].sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );
      setRecentSubmissions(sorted.slice(0, 5));

      setDailyData({
        labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        values: [40, 30, 20, 10, 0, 0, 0],
      });
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const chartData = {
    labels: dailyData.labels,
    datasets: [
      {
        label: "Submissions",
        data: dailyData.values,
        backgroundColor: "rgba(26, 86, 219, 0.7)",
        borderColor: "rgba(26, 86, 219, 1)",
        borderWidth: 1,
        borderRadius: 4,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: "white",
        titleColor: "#1E293B",
        bodyColor: "#64748B",
        borderColor: "#E2E8F0",
        borderWidth: 1,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: "rgba(0,0,0,0.05)",
        },
      },
      x: {
        grid: {
          display: false,
        },
      },
    },
  };

  const getColorClasses = (color: string) => {
    const colorMap: Record<string, { bg: string; text: string }> = {
      primary: { bg: "bg-primary/10", text: "text-primary" },
      "yellow-500": { bg: "bg-yellow-500/10", text: "text-yellow-500" },
      "green-500": { bg: "bg-green-500/10", text: "text-green-500" },
      "gray-500": { bg: "bg-gray-500/10", text: "text-gray-500" },
      "red-500": { bg: "bg-red-500/10", text: "text-red-500" },
    };
    return colorMap[color] || colorMap.primary;
  };

  const MetricCard = ({
    title,
    value,
    icon: Icon,
    trend,
    trendLabel,
    color = "primary",
  }: {
    title: string;
    value: number | string;
    icon: React.ElementType;
    trend?: number;
    trendLabel?: string;
    color?: string;
  }) => {
    const isPositive = trend && trend > 0;
    const isNegative = trend && trend < 0;
    const classes = getColorClasses(color);

    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-card-hover transition-shadow">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-gray-500">{title}</p>
            <p className="text-2xl font-semibold text-gray-800 mt-1">{value}</p>
          </div>
          <div className={`p-2 ${classes.bg} rounded-lg`}>
            <Icon className={`w-5 h-5 ${classes.text}`} strokeWidth={2} />
          </div>
        </div>
        {trend !== undefined && (
          <div className="flex items-center gap-1 mt-3">
            {isPositive && <TrendingUp className="w-4 h-4 text-green-500" />}
            {isNegative && <TrendingDown className="w-4 h-4 text-red-500" />}
            <span
              className={`text-sm font-medium ${isPositive ? "text-green-500" : isNegative ? "text-red-500" : "text-gray-400"}`}
            >
              {isPositive ? "+" : ""}
              {trend}%
            </span>
            <span className="text-sm text-gray-400">
              {trendLabel || "vs last month"}
            </span>
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-500">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-800">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">
          Live view of your temporary ID lifecycle.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Employees"
          value={stats.total}
          icon={Users}
          trend={12}
          color="primary"
        />
        <MetricCard
          title="Pending Print"
          value={stats.pending}
          icon={Clock}
          trend={5}
          color="yellow-500"
        />
        <MetricCard
          title="Printed This Season"
          value={stats.printed}
          icon={Printer}
          trend={10}
          color="green-500"
        />
        <MetricCard
          title="Archived"
          value={stats.archived}
          icon={Archive}
          trend={-3}
          color="gray-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-700">This Week</h3>
            <div className="flex gap-2">
              <button className="px-3 py-1 text-xs font-medium text-primary bg-primary/10 rounded-lg">
                Daily
              </button>
              <button className="px-3 py-1 text-xs font-medium text-gray-500 hover:bg-gray-100 rounded-lg transition">
                Weekly
              </button>
              <button className="px-3 py-1 text-xs font-medium text-gray-500 hover:bg-gray-100 rounded-lg transition">
                Monthly
              </button>
            </div>
          </div>
          <div className="h-56">
            <Bar data={chartData} options={chartOptions} />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">
            Latest Movement
          </h3>
          <div className="space-y-4">
            {recentSubmissions.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">
                No recent submissions
              </p>
            ) : (
              recentSubmissions.map((emp) => (
                <div
                  key={emp.id}
                  className="flex items-start gap-3 pb-3 border-b border-gray-100 last:border-0 last:pb-0"
                >
                  <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-medium text-primary">
                      {emp.name?.charAt(0).toUpperCase() || "?"}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">
                      {emp.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {emp.resubmit_count > 0
                        ? `R${emp.resubmit_count} resubmission`
                        : "New submission"}{" "}
                      • {new Date(emp.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="text-xs font-mono text-gray-400 flex-shrink-0">
                    EID {emp.eid}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary/10 rounded-lg">
              <Printer className="w-6 h-6 text-primary" strokeWidth={2} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-700">
                Print Station
              </h3>
              <p className="text-sm text-gray-500">
                {stats.pending} IDs ready to print. HP LaserJet 4300 is online -
                67 sheets remaining.
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate("/print-queue")}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark transition-colors"
          >
            Open Print Queue
            <ArrowRight className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;