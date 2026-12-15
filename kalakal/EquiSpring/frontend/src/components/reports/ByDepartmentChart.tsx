import React from "react";

interface ByDepartmentChartProps {
  data: { name: string; count: number }[];
}

const ByDepartmentChart: React.FC<ByDepartmentChartProps> = ({ data }) => {
  const maxCount = Math.max(...data.map((d) => d.count), 1);

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
      <h3 className="text-sm font-semibold text-gray-700 mb-4">
        By Department
      </h3>
      <div className="space-y-3">
        {data.length === 0 ? (
          <p className="text-xs text-gray-400 text-center py-4">
            No data available
          </p>
        ) : (
          data.map((item, idx) => (
            <div key={idx}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-gray-600">{item.name}</span>
                <span className="text-xs font-semibold text-gray-800">
                  {item.count}
                </span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-primary h-full rounded-full transition-all duration-500"
                  style={{ width: `${(item.count / maxCount) * 100}%` }}
                ></div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ByDepartmentChart;