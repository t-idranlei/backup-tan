import React from "react";

interface ExpiryPipelineTableProps {
  data: {
    department: string;
    site: string;
    expiredIDs: number;
    urgency: string;
  }[];
}

const ExpiryPipelineTable: React.FC<ExpiryPipelineTableProps> = ({ data }) => {
  const totalIDs = data.reduce((sum, item) => sum + item.expiredIDs, 0);

  const getUrgencyBadge = (urgency: string) => {
    const styles: Record<string, { bg: string; text: string }> = {
      HIGH: { bg: "bg-red-50", text: "text-red-600" },
      MEDIUM: { bg: "bg-yellow-50", text: "text-yellow-600" },
      LOW: { bg: "bg-green-50", text: "text-green-600" },
    };
    const style = styles[urgency] || styles.LOW;
    return (
      <span
        className={`inline-flex px-2 py-0.5 rounded text-[10px] font-semibold ${style.bg} ${style.text}`}
      >
        {urgency}
      </span>
    );
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="flex items-center justify-between p-5 border-b border-gray-100">
        <h3 className="text-sm font-semibold text-gray-700">
          Expiry Pipeline
        </h3>
        <span className="text-[10px] font-medium text-red-600 bg-red-50 px-2 py-1 rounded">
          {totalIDs} IDs expiring soon
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50">
              <th className="text-left px-5 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wider">
                Department
              </th>
              <th className="text-left px-5 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wider">
                Site
              </th>
              <th className="text-left px-5 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wider">
                Expiring IDs
              </th>
              <th className="text-left px-5 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wider">
                Urgency
              </th>
            </tr>
          </thead>
          <tbody>
            {data.length === 0 ? (
              <tr>
                <td colSpan={4} className="text-center py-8">
                  <p className="text-xs text-gray-400">
                    No expiring IDs in this period
                  </p>
                </td>
              </tr>
            ) : (
              data.map((item, idx) => (
                <tr
                  key={idx}
                  className="border-b border-gray-50 hover:bg-gray-50 transition"
                >
                  <td className="px-5 py-3 text-xs font-medium text-gray-800">
                    {item.department}
                  </td>
                  <td className="px-5 py-3 text-xs text-gray-600">
                    {item.site}
                  </td>
                  <td className="px-5 py-3 text-xs font-semibold text-gray-800">
                    {item.expiredIDs}
                  </td>
                  <td className="px-5 py-3">
                    {getUrgencyBadge(item.urgency)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ExpiryPipelineTable;