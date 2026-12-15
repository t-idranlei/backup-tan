import React from "react";

interface StatusBreakdownPrintProps {
  data: {
    active: number;
    expired: number;
    pending: number;
    printed: number;
    total: number;
  };
}

const StatusBreakdownPrint: React.FC<StatusBreakdownPrintProps> = ({ data }) => {
  const items = [
    { label: "Active", value: data.active, color: "bg-primary" },
    { label: "Expired", value: data.expired, color: "bg-red-500" },
    { label: "Pending", value: data.pending, color: "bg-yellow-500" },
    { label: "Printed", value: data.printed, color: "bg-green-500" },
  ];

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-3 shadow-sm overflow-hidden flex flex-col h-full">
      <h3 className="text-xs font-semibold text-gray-700 mb-3 flex-shrink-0">
        Status Breakdown
      </h3>

      <div className="flex-1 flex items-center justify-center">
        <div className="w-full space-y-2">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2">
                <span
                  className={`w-2 h-2 rounded-full ${item.color}`}
                ></span>
                <span className="text-gray-600">{item.label}</span>
              </div>
              <span className="font-semibold text-gray-800">
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 pt-2 border-t border-gray-200 flex items-center justify-between text-xs">
        <span className="font-semibold text-gray-700">Total</span>
        <span className="font-bold text-gray-900">{data.total}</span>
      </div>
    </div>
  );
};

export default StatusBreakdownPrint;