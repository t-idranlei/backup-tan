  import React, { useEffect, useState } from "react";
  import {
    Archive,
    Search,
    CheckSquare,
    Square,
    RefreshCw,
    AlertCircle,
    Eye,
    ChevronLeft,
    ChevronRight,
    Trash2,
    Calendar,
  } from "lucide-react";
  import {
    getEmployees,
    updateEmployee,
    deleteEmployee,
    type Employee,
  } from "../api/employees";
  import toast from "react-hot-toast";
  import PrintPreview from "../components/print/PrintPreview";

  const Archived: React.FC = () => {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [filteredEmployees, setFilteredEmployees] = useState<Employee[]>([]);
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [siteFilter, setSiteFilter] = useState<string>("all");
    const [sites, setSites] = useState<string[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
    const [showModal, setShowModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showPrintPreview, setShowPrintPreview] = useState(false);
    const [printEmployees, setPrintEmployees] = useState<Employee[]>([]);
    const [deleteTarget, setDeleteTarget] = useState<{
      id: number;
      name: string;
    } | null>(null);
    const [isBulkDelete, setIsBulkDelete] = useState(false);
    const [reprinting, setReprinting] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const itemsPerPage = 10;
    const [stats, setStats] = useState({
      total: 0,
      archivedThisMonth: 0,
      totalReprints: 0,
    });

    useEffect(() => {
      fetchArchived();
    }, []);

    useEffect(() => {
      applyFilters();
    }, [employees, searchQuery, siteFilter]);

    useEffect(() => {
      setCurrentPage(1);
    }, [searchQuery, siteFilter]);

    const fetchArchived = async () => {
      try {
        setLoading(true);
        const response = await getEmployees({ limit: 1000 });
        const data = response.data.employees || [];

        const archivedOrPrinted = data.filter(
          (e: Employee) => e.status === "archived" || e.status === "printed",
        );

        const siteSet = new Set<string>();
        archivedOrPrinted.forEach((emp: Employee) => {
          if (emp.Department?.name) {
            siteSet.add(emp.Department.name);
          }
        });
        setSites(Array.from(siteSet));

        const now = new Date();
        const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        const archivedThisMonth = archivedOrPrinted.filter((e: Employee) => {
          const archivedDate = new Date(e.updated_at || e.created_at);
          return archivedDate >= firstDayOfMonth;
        }).length;

        const totalReprints = archivedOrPrinted.reduce(
          (sum: number, emp: Employee) => sum + (emp.reprint_count || 0),
          0,
        );

        setStats({
          total: archivedOrPrinted.length,
          archivedThisMonth,
          totalReprints,
        });

        setEmployees(archivedOrPrinted);
      } catch (error) {
        console.error("Error fetching archived:", error);
        toast.error("Failed to load archived records");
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

    const handleReprint = async (id: number) => {
      try {
        const employee = employees.find((e) => e.id === id);
        if (!employee) return;
    
        await updateEmployee(id, {
          reprint_count: (employee.reprint_count || 0) + 1,
        });
    
        const updatedEmployee = {
          ...employee,
          reprint_count: (employee.reprint_count || 0) + 1,
        };
    
        setPrintEmployees([updatedEmployee]);
        setShowPrintPreview(true);
        await fetchArchived();
        setShowModal(false);
      } catch (error) {
        console.error("Reprint error:", error);
        toast.error("Failed to queue reprint");
      }
    };

    const handleBulkReprint = async () => {
      if (selectedIds.size === 0) {
        toast.error("Please select at least one ID to reprint.");
        return;
      }
    
      setReprinting(true);
      try {
        const selectedEmployees = employees.filter((e) => selectedIds.has(e.id));
    
        for (const emp of selectedEmployees) {
          await updateEmployee(emp.id, {
            reprint_count: (emp.reprint_count || 0) + 1,
          });
        }
    
        const updatedEmployees = selectedEmployees.map((emp) => ({
          ...emp,
          reprint_count: (emp.reprint_count || 0) + 1,
        }));
    
        setPrintEmployees(updatedEmployees);
        setShowPrintPreview(true);
        await fetchArchived();
        setSelectedIds(new Set());
      } catch (error) {
        console.error("Bulk reprint error:", error);
        toast.error("Failed to reprint IDs");
      } finally {
        setReprinting(false);
      }
    };

    const handleDelete = async (id: number, name: string) => {
      setDeleteTarget({ id, name });
      setIsBulkDelete(false);
      setShowDeleteModal(true);
    };

    const handleBulkDelete = async () => {
      if (selectedIds.size === 0) {
        toast.error("Please select at least one ID to delete.");
        return;
      }
      setIsBulkDelete(true);
      setShowDeleteModal(true);
    };

    const confirmDelete = async () => {
      setDeleting(true);
      try {
        if (isBulkDelete) {
          const selectedEmployees = employees.filter((e) =>
            selectedIds.has(e.id),
          );
          for (const emp of selectedEmployees) {
            await deleteEmployee(emp.id);
          }
          toast.success(
            `${selectedIds.size} ID${selectedIds.size > 1 ? "s" : ""} permanently deleted`,
          );
          setSelectedIds(new Set());
        } else if (deleteTarget) {
          await deleteEmployee(deleteTarget.id);
          toast.success(
            `Deleted ${deleteTarget.name} (EID ${employees.find((e) => e.id === deleteTarget.id)?.eid})`,
          );
          setShowModal(false);
        }
        await fetchArchived();
        setShowDeleteModal(false);
        setDeleteTarget(null);
      } catch (error) {
        console.error("Delete error:", error);
        toast.error("Failed to delete");
      } finally {
        setDeleting(false);
      }
    };

    const handlePrintClose = () => {
      setShowPrintPreview(false);
      setPrintEmployees([]);
    };

    const getStatusBadge = (status: string) => {
      const styles: Record<string, { bg: string; text: string }> = {
        archived: { bg: "bg-gray-100", text: "text-gray-700" },
        printed: { bg: "bg-green-50", text: "text-green-700" },
        pending: { bg: "bg-yellow-50", text: "text-yellow-700" },
      };
      const style = styles[status] || styles.archived;
      return (
        <span
          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${style.bg} ${style.text}`}
        >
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
      if (emp.resubmit_count && emp.resubmit_count > 0) {
        return (
          <span className="text-xs font-medium text-purple-600 bg-purple-50 px-2 py-0.5 rounded">
            RS{emp.resubmit_count}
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

    if (loading) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="mt-4 text-gray-500">Loading archived records...</p>
          </div>
        </div>
      );
    }

    return (
      <>
        <div className="space-y-6 print:hidden">
          <div>
            <h1 className="text-2xl font-semibold text-gray-800">Archived</h1>
            <p className="text-sm text-gray-500 mt-1">
              View and manage archived temporary IDs.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gray-100 rounded-lg">
                  <Archive className="w-5 h-5 text-gray-600" strokeWidth={2} />
                </div>
                <div>
                  <p className="text-2xl font-semibold text-gray-800">
                    {stats.total}
                  </p>
                  <p className="text-xs text-gray-500">All related records</p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-50 rounded-lg">
                  <Calendar className="w-5 h-5 text-blue-600" strokeWidth={2} />
                </div>
                <div>
                  <p className="text-2xl font-semibold text-gray-800">
                    {stats.archivedThisMonth}
                  </p>
                  <p className="text-xs text-gray-500">Archived this month</p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-50 rounded-lg">
                  <RefreshCw className="w-5 h-5 text-green-600" strokeWidth={2} />
                </div>
                <div>
                  <p className="text-2xl font-semibold text-gray-800">
                    {stats.totalReprints}
                  </p>
                  <p className="text-xs text-gray-500">Total reprints</p>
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

              <button
                onClick={() => {
                  setSearchQuery("");
                  setSiteFilter("all");
                }}
                className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition"
              >
                Clear
              </button>

              <button
                onClick={fetchArchived}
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
                      Updated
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
                        <Archive
                          className="w-12 h-12 text-gray-300 mx-auto mb-3"
                          strokeWidth={1.5}
                        />
                        <p className="text-gray-500">No archived records</p>
                        <p className="text-sm text-gray-400 mt-1">
                          Printed and archived IDs will appear here.
                        </p>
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
                        <td className="px-4 py-3">{getStatusBadge(emp.status)}</td>
                        <td className="px-4 py-3 text-sm text-gray-500">
                          {emp.updated_at
                            ? new Date(emp.updated_at).toLocaleDateString()
                            : "N/A"}
                        </td>
                        <td className="px-4 py-3">{getFlag(emp)}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleView(emp.id)}
                              className="text-xs text-gray-500 hover:text-primary font-medium flex items-center gap-1"
                            >
                              <Eye className="w-3 h-3" strokeWidth={2} />
                              View
                            </button>
                            <button
                              onClick={() => handleReprint(emp.id)}
                              className="text-xs text-green-600 hover:text-green-700 font-medium flex items-center gap-1"
                            >
                              <RefreshCw className="w-3 h-3" strokeWidth={2} />
                              Reprint
                            </button>
                            <button
                              onClick={() => handleDelete(emp.id, emp.name)}
                              className="text-xs text-red-500 hover:text-red-600 font-medium flex items-center gap-1"
                            >
                              <Trash2 className="w-3 h-3" strokeWidth={2} />
                              Delete
                            </button>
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
                {filteredEmployees.length} archived IDs
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  <ChevronLeft className="w-4 h-4 text-gray-500" strokeWidth={2} />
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
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  <ChevronRight className="w-4 h-4 text-gray-500" strokeWidth={2} />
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
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleBulkReprint}
                disabled={selectedCount === 0 || reprinting}
                className="flex items-center gap-2 px-6 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {reprinting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Reprinting...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4" strokeWidth={2} />
                    Reprint Selected ({selectedCount})
                  </>
                )}
              </button>
              <button
                onClick={handleBulkDelete}
                disabled={selectedCount === 0 || deleting}
                className="flex items-center gap-2 px-6 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {deleting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" strokeWidth={2} />
                    Delete Selected ({selectedCount})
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
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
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
                      <p>{getStatusBadge(selectedEmployee.status)}</p>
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
                        Updated
                      </p>
                      <p className="text-sm text-gray-600">
                        {selectedEmployee.updated_at
                          ? new Date(
                              selectedEmployee.updated_at,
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
                  </div>
                </div>
                <div className="flex justify-end gap-3 p-6 border-t border-gray-100">
                  <button
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition"
                  >
                    Close
                  </button>
                  <button
                    onClick={() => handleReprint(selectedEmployee.id)}
                    className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition flex items-center gap-2"
                  >
                    <RefreshCw className="w-4 h-4" strokeWidth={2} />
                    Reprint
                  </button>
                  <button
                    onClick={() =>
                      handleDelete(selectedEmployee.id, selectedEmployee.name)
                    }
                    className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 transition flex items-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={2} />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          )}

          {showDeleteModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
              <div className="bg-white rounded-xl shadow-modal w-full max-w-md">
                <div className="p-6">
                  <div className="flex items-center gap-3 text-red-600 mb-4">
                    <AlertCircle className="w-6 h-6" strokeWidth={2} />
                    <h2 className="text-lg font-semibold">Confirm Delete</h2>
                  </div>
                  <p className="text-sm text-gray-600">
                    {isBulkDelete
                      ? `Are you sure you want to permanently delete ${selectedIds.size} archived ID(s)?`
                      : `Are you sure you want to permanently delete ${deleteTarget?.name}?`}
                  </p>
                  <p className="text-sm text-red-500 mt-2 font-medium">
                    This action cannot be undone.
                  </p>
                  <div className="flex justify-end gap-3 mt-6">
                    <button
                      onClick={() => setShowDeleteModal(false)}
                      className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={confirmDelete}
                      disabled={deleting}
                      className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 transition flex items-center gap-2"
                    >
                      {deleting ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          Deleting...
                        </>
                      ) : (
                        <>
                          <Trash2 className="w-4 h-4" strokeWidth={2} />
                          Delete Permanently
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {showPrintPreview && (
          <PrintPreview
            employees={printEmployees}
            onClose={handlePrintClose}
          />
        )}
      </>
    );
  };

  export default Archived;