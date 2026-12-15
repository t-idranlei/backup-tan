import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Printer, RefreshCw, BellRing } from "lucide-react";
import { getPrintStation, updatePrintStation, type PrintStation } from "../../api/settings";
import { useAuth } from "../../context/AuthContext";

const REFRESH_OPTIONS = [
  { label: "3 seconds", value: 3 },
  { label: "5 seconds", value: 5 },
  { label: "10 seconds", value: 10 },
  { label: "30 seconds", value: 30 },
  { label: "60 seconds", value: 60 },
];

const PrintStationTab: React.FC = () => {
  const { admin } = useAuth();
  const isSuperAdmin = admin?.role === "super_admin";

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState<PrintStation>({
    printer_name: "",
    auto_refresh_sec: 5,
    expiry_reminder: true,
  });

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getPrintStation();
        setData(res.data);
      } catch (error) {
        console.error("Error fetching print station:", error);
        toast.error("Failed to load print station settings");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSave = async () => {
    try {
      setSaving(true);
      const res = await updatePrintStation(data);
      setData(res.data);
      toast.success("Print station settings saved");
    } catch (error) {
      console.error("Error saving print station:", error);
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-gray-500">Loading print station...</div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
      <div className="px-6 py-4 border-b border-gray-100">
        <p className="text-xs font-semibold text-gray-400 tracking-wider uppercase mb-1">
          Print Station
        </p>
        <h2 className="text-lg font-semibold text-gray-800">Default printer</h2>
      </div>

      {!isSuperAdmin && (
        <div className="mx-6 mt-4 rounded-lg bg-amber-50 border border-amber-200 px-4 py-2 text-sm text-amber-700">
          View only — only super admins can edit these settings.
        </div>
      )}

      <div className="p-6 space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Printer name
          </label>
          <div className="relative">
            <Printer className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={data.printer_name}
              onChange={(e) => setData({ ...data, printer_name: e.target.value })}
              disabled={!isSuperAdmin}
              placeholder="e.g. HP LaserJet 4300"
              className="w-full pl-10 pr-3 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition disabled:bg-gray-50 disabled:text-gray-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Auto-refresh interval
          </label>
          <div className="relative">
            <RefreshCw className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <select
              value={data.auto_refresh_sec}
              onChange={(e) =>
                setData({ ...data, auto_refresh_sec: parseInt(e.target.value) })
              }
              disabled={!isSuperAdmin}
              className="w-full pl-10 pr-8 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition bg-white disabled:bg-gray-50 disabled:text-gray-500"
            >
              {REFRESH_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="border border-gray-200 rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-start gap-3">
            <BellRing className="w-5 h-5 text-gray-400 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-gray-800">Expiry reminders</p>
              <p className="text-xs text-gray-500 mt-0.5">
                Flag IDs expiring within 60 days.
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={data.expiry_reminder}
            onChange={(e) => setData({ ...data, expiry_reminder: e.target.checked })}
            disabled={!isSuperAdmin}
            className="w-5 h-5 accent-primary cursor-pointer disabled:cursor-not-allowed"
          />
        </div>

        {isSuperAdmin && (
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2.5 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? "Saving..." : "Save changes"}
          </button>
        )}
      </div>
    </div>
  );
};

export default PrintStationTab;