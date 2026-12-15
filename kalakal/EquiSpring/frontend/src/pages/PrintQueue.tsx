import React, { useEffect, useState } from "react";
import {
  Printer,
  Search,
  CheckSquare,
  Square,
  RefreshCw,
  AlertCircle,
  Eye,
  ChevronLeft,
  ChevronRight,
  Archive,
  X,
  Link,
  Clock,
} from "lucide-react";
import { getEmployees, updateEmployee, type Employee } from "../api/employees";
import toast from "react-hot-toast";
import PrintPreview from "../components/print/PrintPreview";
import { mediaUrl } from "../api/media";

const PrintQueue: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [filteredEmployees, setFilteredEmployees] = useState<Employee[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [siteFilter, setSiteFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sites, setSites] = useState<string[]>([]);
  const [printing, setPrinting] = useState(false);
  const [, setArchiving] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(
    null,
  );
  const [showModal, setShowModal] = useState(false);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [printEmployees, setPrintEmployees] = useState<Employee[]>([]);
  const itemsPerPage = 10;
  const [stats, setStats] = useState({
    pending: 0,
    printed: 0,
    archived: 0,
  });

  useEffect(() => {
    fetchEmployees();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [employees, searchQuery, siteFilter, statusFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, siteFilter, statusFilter]);

  const getDisplayStatus = (emp: Employee): string => {
    if (emp.status === "pending" && emp.reprint_count > 0) {
      return "printed";
    }
    return emp.status;
  };

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const response = await getEmployees({ limit: 1000 });
      const allData = response.data.employees || [];

      const siteSet = new Set<string>();
      allData.forEach((emp: Employee) => {
        if (emp.Department?.name) {
          siteSet.add(emp.Department.name);
        }
      });
      setSites(Array.from(siteSet));

      const pendingCount = allData.filter(
        (e: Employee) => e.status === "pending",
      ).length;
      const printedCount = allData.filter(
        (e: Employee) => e.status === "printed",
      ).length;
      const archivedCount = allData.filter(
        (e: Employee) => e.status === "printed" || e.status === "archived",
      ).length;

      setStats({
        pending: pendingCount,
        printed: printedCount,
        archived: archivedCount,
      });

      const pendingOnly = allData.filter(
        (e: Employee) => e.status === "pending",
      );
      setEmployees(pendingOnly);
    } catch (error) {
      console.error("Error fetching employees:", error);
      toast.error("Failed to load employees");
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...employees];

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(
        (emp) =>
          emp.name?.toLowerCase().includes(query) ||
          emp.eid?.toLowerCase().includes(query),
      );
    }

    if (siteFilter !== "all") {
      filtered = filtered.filter((emp) => emp.Department?.name === siteFilter);
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter(
        (emp) => getDisplayStatus(emp) === statusFilter,
      );
    }

    filtered.sort((a, b) => {
      const eidA = parseInt(a.eid);
      const eidB = parseInt(b.eid);
      return eidB - eidA;
    });

    setFilteredEmployees(filtered);
  };

  const toggleSelect = (id: number) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const toggleSelectAll = () => {
    const visibleIds = paginatedEmployees.map((e) => e.id);
    const allSelected = visibleIds.every((id) => selectedIds.has(id));
    const newSelected = new Set(selectedIds);
    if (allSelected) {
      visibleIds.forEach((id) => newSelected.delete(id));
    } else {
      visibleIds.forEach((id) => newSelected.add(id));
    }
    setSelectedIds(newSelected);
  };

  const handleView = (id: number) => {
    const employee = employees.find((e) => e.id === id);
    if (employee) {
      setSelectedEmployee(employee);
      setShowModal(true);
    }
  };

  const handlePrintSingle = async (id: number) => {
    try {
      const employee = employees.find((e) => e.id === id);
      if (!employee) return;

      await updateEmployee(id, { status: "printed" });
      setPrintEmployees([employee]);
      setShowPrintPreview(true);
      await fetchEmployees();
    } catch (error) {
      console.error("Print error:", error);
      toast.error("Failed to queue print");
    }
  };

  // Orphaned during the post-UAT pass: no control is wired to it yet.
  // @ts-ignore TS6133 - kept for the reprint button that is due to return.
  const handleReprint = async (id: number) => {
    try {
      const employee = employees.find((e) => e.id === id);
      if (!employee) return;

      await updateEmployee(id, {
        status: "printed",
        reprint_count: (employee.reprint_count || 0) + 1,
      });

      const updatedEmployee = {
        ...employee,
        status: "printed",
        reprint_count: (employee.reprint_count || 0) + 1,
      };
      setPrintEmployees([updatedEmployee]);
      setShowPrintPreview(true);
      await fetchEmployees();
    } catch (error) {
      console.error("Reprint error:", error);
      toast.error("Failed to queue reprint");
    }
  };

  const handleArchiveSingle = async (id: number) => {
    try {
      const employee = employees.find((e) => e.id === id);
      if (!employee) return;

      await updateEmployee(id, { status: "archived" });
      toast.success(`Archived ${employee.name} (EID ${employee.eid})`);
      await fetchEmployees();
      setShowModal(false);
    } catch (error) {
      console.error("Archive error:", error);
      toast.error("Failed to archive");
    }
  };

  // Orphaned during the post-UAT pass: the bulk-archive control is gone.
  // @ts-ignore TS6133 - kept for the bulk-archive button that is due to return.
  const handleArchive = async () => {
    if (selectedIds.size === 0) {
      toast.error("Please select at least one ID to archive.");
      return;
    }

    setArchiving(true);
    try {
      const selectedEmployees = employees.filter((e) => selectedIds.has(e.id));

      for (const emp of selectedEmployees) {
        await updateEmployee(emp.id, { status: "archived" });
      }

      toast.success(
        `${selectedIds.size} ID${selectedIds.size > 1 ? "s" : ""} archived successfully`,
      );

      await fetchEmployees();
      setSelectedIds(new Set());
    } catch (error) {
      console.error("Archive error:", error);
      toast.error("Failed to archive IDs");
    } finally {
      setArchiving(false);
    }
  };

  const handlePrint = async () => {
    if (selectedIds.size === 0) {
      toast.error("Please select at least one ID to print.");
      return;
    }

    setPrinting(true);
    try {
      const selectedEmployees = employees.filter((e) => selectedIds.has(e.id));

      for (const emp of selectedEmployees) {
        if (emp.status === "pending") {
          await updateEmployee(emp.id, { status: "printed" });
        }
      }

      setPrintEmployees(selectedEmployees);
      setShowPrintPreview(true);

      await fetchEmployees();
      setSelectedIds(new Set());
    } catch (error) {
      toast.error("Failed to prepare IDs for printing");
    } finally {
      setPrinting(false);
    }
  };

  const handlePrintClose = () => {
    setShowPrintPreview(false);
    setPrintEmployees([]);
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, { bg: string; text: string; dot: string }> = {
      pending: {
        bg: "bg-yellow-50",
        text: "text-yellow-700",
        dot: "bg-yellow-500",
      },
      printed: {
        bg: "bg-green-50",
        text: "text-green-700",
        dot: "bg-green-500",
      },
      archived: { bg: "bg-gray-50", text: "text-gray-700", dot: "bg-gray-500" },
    };
    const style = styles[status] || styles.pending;
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${style.bg} ${style.text}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`}></span>
        {status.toUpperCase()}
      </span>
    );
  };

  const getFlag = (emp: Employee) => {
    if (emp.reprint_count && emp.reprint_count > 0) {
      return (
        <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
          R{emp.reprint_count}
        </span>
      );
    }

    const isNew =
      new Date(emp.date_of_hire).getTime() > Date.now() - 24 * 60 * 60 * 1000;
    if (isNew && emp.status === "pending") {
      return (
        <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-0.5 rounded">
          NEW
        </span>
      );
    }

    return null;
  };

  const totalPages = Math.ceil(filteredEmployees.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedEmployees = filteredEmployees.slice(
    startIndex,
    startIndex + itemsPerPage,
  );
  const selectedCount = selectedIds.size;
  const pageCount = Math.ceil(selectedCount / 2);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-500">Loading print queue...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6 print:hidden">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800">Print Queue</h1>
          <p className="text-sm text-gray-500 mt-1">
            Review and prepare temporary IDs for printing.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <Clock className="w-5 h-5 text-yellow-600" strokeWidth={2} />
              </div>
              <div>
                <p className="text-2xl font-semibold text-gray-800">
                  {stats.pending}
                </p>
                <p className="text-xs text-gray-500">PENDING</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Printer className="w-5 h-5 text-green-600" strokeWidth={2} />
              </div>
              <div>
                <p className="text-2xl font-semibold text-gray-800">
                  {stats.printed}
                </p>
                <p className="text-xs text-gray-500">PRINTED</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-100 rounded-lg">
                <Archive className="w-5 h-5 text-gray-600" strokeWidth={2} />
              </div>
              <div>
                <p className="text-2xl font-semibold text-gray-800">
                  {stats.archived}
                </p>
                <p className="text-xs text-gray-500">ARCHIVED</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="flex flex-wrap gap-3 items-center">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
                  strokeWidth={2}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name or EID..."
                  className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                />
              </div>
            </div>

            <select
              value={siteFilter}
              onChange={(e) => setSiteFilter(e.target.value)}
              className="px-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white"
            >
              <option value="all">All sites</option>
              {sites.map((site) => (
                <option key={site} value={site}>
                  {site}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white"
            >
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="printed">Printed</option>
              <option value="archived">Archived</option>
            </select>

            <button
              onClick={() => {
                setSearchQuery("");
                setSiteFilter("all");
                setStatusFilter("all");
              }}
              className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition"
            >
              Clear
            </button>

            <button
              onClick={fetchEmployees}
              className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition flex items-center gap-1"
            >
              <RefreshCw className="w-4 h-4" strokeWidth={2} />
              Refresh
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-3 text-left">
                    <button
                      onClick={toggleSelectAll}
                      className="text-gray-400 hover:text-gray-600 transition"
                    >
                      {paginatedEmployees.length > 0 &&
                      paginatedEmployees.every((e) => selectedIds.has(e.id)) ? (
                        <CheckSquare
                          className="w-5 h-5 text-primary"
                          strokeWidth={2}
                        />
                      ) : (
                        <Square className="w-5 h-5" strokeWidth={2} />
                      )}
                    </button>
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                    EID
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Name
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Site
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date of Hire
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Flag
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedEmployees.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-12">
                      <AlertCircle
                        className="w-12 h-12 text-gray-300 mx-auto mb-3"
                        strokeWidth={1.5}
                      />
                      <p className="text-gray-500">No employees found</p>
                    </td>
                  </tr>
                ) : (
                  paginatedEmployees.map((emp) => (
                    <tr
                      key={emp.id}
                      className="border-b border-gray-100 hover:bg-gray-50 transition"
                    >
                      <td className="px-4 py-3">
                        <button
                          onClick={() => toggleSelect(emp.id)}
                          className="text-gray-400 hover:text-gray-600 transition"
                        >
                          {selectedIds.has(emp.id) ? (
                            <CheckSquare
                              className="w-5 h-5 text-primary"
                              strokeWidth={2}
                            />
                          ) : (
                            <Square className="w-5 h-5" strokeWidth={2} />
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-sm font-mono text-gray-600">
                        {emp.eid}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-gray-800">
                        {emp.name}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500">
                        {emp.Department?.name || "N/A"}
                      </td>
                      <td className="px-4 py-3">
                        {getStatusBadge(getDisplayStatus(emp))}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500">
                        {emp.date_of_hire
                          ? new Date(emp.date_of_hire).toLocaleDateString()
                          : "N/A"}
                      </td>
                      <td className="px-4 py-3">{getFlag(emp)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 flex-wrap">
                          <button
                            onClick={() => handleView(emp.id)}
                            className="text-xs text-gray-500 hover:text-primary font-medium flex items-center gap-1"
                          >
                            <Eye className="w-3 h-3" strokeWidth={2} />
                            View
                          </button>

                          {getDisplayStatus(emp) === "pending" && (
                            <button
                              onClick={() => handlePrintSingle(emp.id)}
                              className="text-xs text-primary hover:text-primary-dark font-medium flex items-center gap-1"
                            >
                              <Printer className="w-3 h-3" strokeWidth={2} />
                              Print
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {totalPages > 1 && (
          <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex items-center justify-between">
            <div className="text-sm text-gray-500">
              Showing {startIndex + 1} -{" "}
              {Math.min(startIndex + itemsPerPage, filteredEmployees.length)} of{" "}
              {filteredEmployees.length}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                <ChevronLeft
                  className="w-4 h-4 text-gray-500"
                  strokeWidth={2}
                />
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                let pageNum: number;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (currentPage <= 3) {
                  pageNum = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = currentPage - 2 + i;
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => setCurrentPage(pageNum)}
                    className={`w-8 h-8 rounded-lg text-sm font-medium transition ${
                      currentPage === pageNum
                        ? "bg-primary text-white"
                        : "text-gray-500 hover:bg-gray-100"
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
                className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                <ChevronRight
                  className="w-4 h-4 text-gray-500"
                  strokeWidth={2}
                />
              </button>
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm text-gray-600">
            <span>
              Selected: <strong>{selectedCount}</strong> ID
              {selectedCount !== 1 ? "s" : ""}
            </span>
            {selectedCount > 0 && (
              <span className="text-gray-400">
                · {pageCount} page{pageCount > 1 ? "s" : ""}
              </span>
            )}
          </div>
          <div className="flex gap-3">
            <button
              onClick={handlePrint}
              disabled={selectedCount === 0 || printing}
              className="flex items-center gap-2 px-6 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {printing ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Printing...
                </>
              ) : (
                <>
                  <Printer className="w-4 h-4" strokeWidth={2} />
                  Print Selected ({selectedCount})
                </>
              )}
            </button>
          </div>
        </div>

        {showModal && selectedEmployee && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
            <div className="bg-white rounded-xl shadow-modal w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between p-6 border-b border-gray-100">
                <h2 className="text-xl font-semibold text-gray-800">
                  Employee Details
                </h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="p-1 text-gray-400 hover:text-gray-600 transition"
                >
                  <X className="w-5 h-5" strokeWidth={2} />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wider">
                      EID
                    </p>
                    <p className="text-sm font-medium text-gray-800">
                      {selectedEmployee.eid}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wider">
                      Status
                    </p>
                    <p>{getStatusBadge(getDisplayStatus(selectedEmployee))}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-xs text-gray-400 uppercase tracking-wider">
                      Name
                    </p>
                    <p className="text-sm font-medium text-gray-800">
                      {selectedEmployee.name}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wider">
                      Site
                    </p>
                    <p className="text-sm text-gray-600">
                      {selectedEmployee.Department?.name || "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wider">
                      Date of Hire
                    </p>
                    <p className="text-sm text-gray-600">
                      {selectedEmployee.date_of_hire
                        ? new Date(
                            selectedEmployee.date_of_hire,
                          ).toLocaleDateString()
                        : "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wider">
                      Emergency Contact
                    </p>
                    <p className="text-sm text-gray-600">
                      {selectedEmployee.emergency_contact || "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wider">
                      Resubmit Count
                    </p>
                    <p className="text-sm text-gray-600">
                      {selectedEmployee.resubmit_count || 0}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wider">
                      Reprint Count
                    </p>
                    <p className="text-sm text-gray-600">
                      {selectedEmployee.reprint_count || 0}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-xs text-gray-400 uppercase tracking-wider">
                      Remarks
                    </p>
                    <p className="text-sm text-gray-600">
                      {selectedEmployee.remarks || "N/A"}
                    </p>
                  </div>
                  {selectedEmployee.photo_url && (
                    <div className="col-span-2">
                      <p className="text-xs text-gray-400 uppercase tracking-wider">
                        Photo
                      </p>
                      <a
                        href={mediaUrl(selectedEmployee.photo_url) || undefined}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-primary hover:underline flex items-center gap-1"
                      >
                        <Link className="w-3 h-3" strokeWidth={2} />
                        View Photo
                      </a>
                    </div>
                  )}
                  {selectedEmployee.signature_url && (
                    <div className="col-span-2">
                      <p className="text-xs text-gray-400 uppercase tracking-wider">
                        Signature
                      </p>
                      <a
                        href={mediaUrl(selectedEmployee.signature_url) || undefined}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-primary hover:underline flex items-center gap-1"
                      >
                        <Link className="w-3 h-3" strokeWidth={2} />
                        View Signature
                      </a>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex justify-end gap-3 p-6 border-t border-gray-100">
                <button
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition"
                >
                  Close
                </button>
                {getDisplayStatus(selectedEmployee) === "printed" && (
                  <button
                    onClick={() => handleArchiveSingle(selectedEmployee.id)}
                    className="px-4 py-2 text-sm bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition flex items-center gap-2"
                  >
                    <Archive className="w-4 h-4" strokeWidth={2} />
                    Archive
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {showPrintPreview && (
        <PrintPreview employees={printEmployees} onClose={handlePrintClose} />
      )}
    </>
  );
};

export default PrintQueue;
