import React, { useEffect, useState, useRef } from "react";
import { Printer, Download } from "lucide-react";
import toast from "react-hot-toast";
import api from "../api/axios";
import ReportFilters from "../components/reports/ReportFilters";
import ReportMetrics from "../components/reports/ReportMetrics";
import MonthlyTrendChart from "../components/reports/MonthlyTrendChart";
import StatusBreakdownChart from "../components/reports/StatusBreakdownChart";
import ByDepartmentChart from "../components/reports/ByDepartmentChart";
import BySiteChart from "../components/reports/BySiteChart";
import DailyIssuanceChart from "../components/reports/DailyIssuanceChart";
import ExpiryPipelineTable from "../components/reports/ExpiryPipelineTable";
import {
  getSummary,
  getMonthlyTrend,
  getStatusBreakdown,
  getByDepartment,
  getBySite,
  getDailyIssuance,
  getExpiryPipeline,
} from "../api/reports";

interface Department {
  id: number;
  name: string;
  code: string;
}

const Reports: React.FC = () => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const hasFetchedInitial = useRef(false);

  const today = new Date().toISOString().split("T")[0];
  const startOfYear = `${new Date().getFullYear()}-01-01`;

  const [startDate, setStartDate] = useState(startOfYear);
  const [endDate, setEndDate] = useState(today);
  const [site, setSite] = useState("all");
  const [department, setDepartment] = useState("all");
  const [status, setStatus] = useState("all");

  const [summary, setSummary] = useState({
    totalIDs: 0,
    activeIDs: 0,
    expiredIDs: 0,
    averageIssuance: 0,
  });

  const [monthlyTrend, setMonthlyTrend] = useState([]);
  const [statusBreakdown, setStatusBreakdown] = useState({
    active: 0,
    expired: 0,
    pending: 0,
    printed: 0,
    total: 0,
  });
  const [byDepartment, setByDepartment] = useState([]);
  const [bySite, setBySite] = useState([]);
  const [dailyIssuance, setDailyIssuance] = useState([]);
  const [expiryPipeline, setExpiryPipeline] = useState([]);

  useEffect(() => {
    if (hasFetchedInitial.current) return;
    hasFetchedInitial.current = true;

    const init = async () => {
      try {
        const response = await api.get("/departments");
        setDepartments(response.data.data || []);
      } catch (error) {
        console.error("Error fetching departments:", error);
      }
      await fetchAllReports();
    };

    init();
  }, []);

  useEffect(() => {
    if (!hasFetchedInitial.current) return;
    fetchAllReports();
  }, [startDate, endDate, site, department, status]);

  const fetchAllReports = async () => {
    try {
      setLoading(true);
      const params = { startDate, endDate, site, department, status };

      const [
        summaryRes,
        trendRes,
        statusRes,
        deptRes,
        siteRes,
        dailyRes,
        expiryRes,
      ] = await Promise.all([
        getSummary(params),
        getMonthlyTrend(params),
        getStatusBreakdown(params),
        getByDepartment(params),
        getBySite(params),
        getDailyIssuance(params),
        getExpiryPipeline(params),
      ]);

      setSummary(summaryRes.data);
      setMonthlyTrend(trendRes.data);
      setStatusBreakdown(statusRes.data);
      setByDepartment(deptRes.data);
      setBySite(siteRes.data);
      setDailyIssuance(dailyRes.data);
      setExpiryPipeline(expiryRes.data);
    } catch (error) {
      console.error("Error fetching reports:", error);
      toast.error("Failed to load reports");
    } finally {
      setLoading(false);
    }
  };

  const handlePrintReport = () => {
    window.print();
  };

  const handleExportPDF = () => {
    toast.success("PDF export coming soon");
  };

  return (
    <div className="space-y-4 print:p-4">
      <div className="flex items-center justify-between print:mb-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800">Reports</h1>
          <p className="text-sm text-gray-500 mt-1">
            Temporary ID issuance analytics across all sites and departments.
          </p>
        </div>
        <div className="flex gap-2 print:hidden">
          <button
            onClick={handlePrintReport}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition"
          >
            <Printer className="w-4 h-4" strokeWidth={2} />
            Print Report
          </button>
          <button
            onClick={handleExportPDF}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary-dark transition"
          >
            <Download className="w-4 h-4" strokeWidth={2} />
            Export PDF
          </button>
        </div>
      </div>

      <div className="print:hidden">
        <ReportFilters
          startDate={startDate}
          endDate={endDate}
          site={site}
          department={department}
          status={status}
          departments={departments}
          onStartDateChange={setStartDate}
          onEndDateChange={setEndDate}
          onSiteChange={setSite}
          onDepartmentChange={setDepartment}
          onStatusChange={setStatus}
        />
      </div>

      <ReportMetrics
        totalIDs={summary.totalIDs}
        activeIDs={summary.activeIDs}
        expiredIDs={summary.expiredIDs}
        averageIssuance={summary.averageIssuance}
      />

      <div className="grid grid-cols-[65%_35%] gap-4">
        <MonthlyTrendChart data={monthlyTrend} />
        <StatusBreakdownChart data={statusBreakdown} />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <ByDepartmentChart data={byDepartment} />
        <BySiteChart data={bySite} />
        <DailyIssuanceChart data={dailyIssuance} />
      </div>

      <ExpiryPipelineTable data={expiryPipeline} />
    </div>
  );
};

export default Reports;