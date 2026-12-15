import React, { useEffect, useState, useRef } from "react";
import { Printer } from "lucide-react";
import toast from "react-hot-toast";
import ReportFilters from "../components/reports/ReportFilters";
import ReportMetrics from "../components/reports/ReportMetrics";
import MonthlyTrendChart from "../components/reports/MonthlyTrendChart";
import BySiteChart from "../components/reports/BySiteChart";
import DailyIssuanceChart from "../components/reports/DailyIssuanceChart";
import ExpiryPipelineTable from "../components/reports/ExpiryPipelineTable";
import StatusBreakdownPrint from "../components/reports/StatusBreakdownPrint";
import { getVisibleSites } from "../api/sites";
import {
  getSummary,
  getMonthlyTrend,
  getStatusBreakdown,
  getBySite,
  getDailyIssuance,
  getExpiryPipeline,
} from "../api/reports";

const Reports: React.FC = () => {
  const [sites, setSites] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const hasFetchedInitial = useRef(false);

  const today = new Date().toISOString().split("T")[0];
  const startOfYear = `${new Date().getFullYear()}-01-01`;

  const [startDate, setStartDate] = useState(startOfYear);
  const [endDate, setEndDate] = useState(today);
  const [site, setSite] = useState("all");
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
  const [bySite, setBySite] = useState([]);
  const [dailyIssuance, setDailyIssuance] = useState([]);
  const [expiryPipeline, setExpiryPipeline] = useState([]);

  useEffect(() => {
    if (hasFetchedInitial.current) return;
    hasFetchedInitial.current = true;

    const init = async () => {
      try {
        const response = await getVisibleSites();
        setSites(response.data || []);
      } catch (error) {
        console.error("Error fetching visible sites:", error);
      }
      await fetchAllReports();
    };

    init();
  }, []);

  useEffect(() => {
    if (!hasFetchedInitial.current) return;
    fetchAllReports();
  }, [startDate, endDate, site, status]);

  const fetchAllReports = async () => {
    try {
      setLoading(true);
      const params = { startDate, endDate, site, status };

      const [summaryRes, trendRes, statusRes, siteRes, dailyRes, expiryRes] =
        await Promise.all([
          getSummary(params),
          getMonthlyTrend(params),
          getStatusBreakdown(params),
          getBySite(params),
          getDailyIssuance(params),
          getExpiryPipeline(params),
        ]);

      setSummary(summaryRes.data);
      setMonthlyTrend(trendRes.data);
      setStatusBreakdown(statusRes.data);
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

  const handlePrintReport = async () => {
    try {
      const printWindow = window.open("", "_blank");
      if (!printWindow) {
        toast.error("Please allow popups to print");
        return;
      }

      const reportContent = document.getElementById("report-content");
      if (!reportContent) {
        toast.error("Report content not found");
        return;
      }

      const html2canvas = (await import("html2canvas")).default;

      const canvas = await html2canvas(reportContent, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
      });

      const imgData = canvas.toDataURL("image/png");
      const printDate = new Date().toLocaleString();

      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>EquiSpring Reports - ${printDate}</title>
            <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
            <style>
              @page { 
                size: A4 landscape; 
                margin: 0;
              }
    
              * {
                box-sizing: border-box;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
    
              html, body {
                width: 100%;
                height: 100%;
                margin: 0;
                padding: 0;
                overflow: hidden;
              }
    
              body {
                font-family: 'Inter', sans-serif;
                color: #1e293b;
                background: white;
                display: flex;
                justify-content: center;
                align-items: center;
              }
    
              .report-wrapper {
                width: 100%;
                height: 100%;
                padding: 8px 12px;
                margin: 0;
                display: flex;
                flex-direction: column;
              }
    
              .print-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding-bottom: 4px;
                border-bottom: 1.5px solid #1A56DB;
                margin-bottom: 6px;
                width: 100%;
                flex-shrink: 0;
              }
    
              .print-header h1 { font-size: 11px; margin: 0; color: #1A56DB; }
              .print-header .meta { font-size: 7px; color: #64748b; text-align: right; }
              .print-header .meta strong { color: #1e293b; display: block; font-size: 8px; }
    
              .report-image-container {
                flex: 1;
                display: flex;
                justify-content: center;
                align-items: center;
                overflow: hidden;
                min-height: 0;
                width: 100%;
              }
    
              img {
                max-width: 100%;
                max-height: 100%;
                width: 100%;
                height: auto;
                object-fit: contain;
                display: block;
              }
    
              .print-footer {
                margin-top: 6px;
                padding-top: 3px;
                border-top: 1px solid #e5e7eb;
                text-align: center;
                font-size: 7px;
                color: #94a3b8;
                width: 100%;
                flex-shrink: 0;
              }
            </style>
          </head>
          <body>
            <div class="report-wrapper">
              <div class="print-header">
                <h1>EquiSpring - ID Issuance Report</h1>
                <div class="meta">
                  <strong>Generated: ${printDate}</strong>
                  Date Range: ${startDate} to ${endDate}
                </div>
              </div>
    
              <div class="report-image-container">
                <img src="${imgData}" />
              </div>
    
              <div class="print-footer">
                EquiSpring v1.0.0 · Confidential Report · Equicom Services, Inc.
              </div>
            </div>
          </body>
        </html>
      `);

      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 500);
    } catch (error) {
      console.error("Print error:", error);
      toast.error("Failed to print report");
    }
  };
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-500">Loading reports...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 w-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800">Reports</h1>
          <p className="text-sm text-gray-500 mt-1">
            Temporary ID issuance analytics across all sites and departments.
          </p>
        </div>
        <button
          onClick={handlePrintReport}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary-dark transition"
        >
          <Printer className="w-4 h-4" strokeWidth={2} />
          Print Report
        </button>
      </div>

      <div id="report-content" className="space-y-3 w-full">
        <div className="print:hidden" data-html2canvas-ignore="true">
          <ReportFilters
            startDate={startDate}
            endDate={endDate}
            site={site}
            status={status}
            sites={sites}
            onStartDateChange={setStartDate}
            onEndDateChange={setEndDate}
            onSiteChange={setSite}
            onStatusChange={setStatus}
          />
        </div>

        <ReportMetrics
          totalIDs={summary.totalIDs}
          activeIDs={summary.activeIDs}
          expiredIDs={summary.expiredIDs}
          averageIssuance={summary.averageIssuance}
        />

        <div className="grid grid-cols-2 gap-3 items-stretch">
          <BySiteChart data={bySite} />
          <StatusBreakdownPrint data={statusBreakdown} />
        </div>

        <div className="print:hidden" data-html2canvas-ignore="true">
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3 items-stretch">
              <MonthlyTrendChart data={monthlyTrend} />
              <DailyIssuanceChart data={dailyIssuance} />
            </div>
          </div>
        </div>

        <ExpiryPipelineTable data={expiryPipeline} />
      </div>
    </div>
  );
};

export default Reports;
