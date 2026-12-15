import React from "react";

interface BySiteChartProps {
  data: { name: string; count: number }[];
}

const BySiteChart: React.FC<BySiteChartProps> = ({ data }) => {
  const maxCount = Math.max(...data.map((d) => d.count), 1);

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-3 shadow-sm flex flex-col h-full overflow-hidden">
      <h3 className="text-xs font-semibold text-gray-700 mb-2 flex-shrink-0">
        By Site
      </h3>
      <div className="flex-1 flex flex-col justify-end space-y-1.5 overflow-auto min-h-0">
        {data.length === 0 ? (
          <p className="text-[10px] text-gray-400 text-center py-4">
            No data available
          </p>
        ) : (
          data.map((item, idx) => (
            <div key={idx}>
              <div className="flex items-center justify-between mb-0.5">
                <span className="text-[10px] text-gray-600">{item.name}</span>
                <span className="text-[10px] font-semibold text-gray-800">
                  {item.count}
                </span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-1 overflow-hidden">
                <div
                  className="bg-blue-500 h-full rounded-full transition-all duration-500"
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

export default BySiteChart;