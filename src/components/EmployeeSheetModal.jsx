import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  FaPlus,
  FaSave,
  FaTrash,
  FaTimes,
  FaFileCsv,
  FaTable,
} from "react-icons/fa";
import {
  listEmployeeSheetRowsApi,
  saveEmployeeSheetBulkApi,
  deleteEmployeeSheetRowApi,
} from "../apis/employeeSheet";

const createEmptyRow = () => ({
  _id: `temp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
  employeeName: "",
  designation: "",
  joiningDate: "",
  monthlySalary: "",
  incentiveDetails: "",
  mobileNumber: "",
  status: "Active",
});

export default function EmployeeSheetModal({ isOpen, onClose, themeColors }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    (async () => {
      setLoading(true);
      const data = await listEmployeeSheetRowsApi();
      if (active) {
        setRows(data.length > 0 ? data : [createEmptyRow()]);
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCellChange = (index, field, value) => {
    setRows((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  };

  const handleAddRow = () => {
    setRows((prev) => [...prev, createEmptyRow()]);
  };

  const handleDeleteRow = async (index) => {
    const target = rows[index];
    const remaining = rows.filter((_, i) => i !== index);
    setRows(remaining.length > 0 ? remaining : [createEmptyRow()]);
    await deleteEmployeeSheetRowApi(target?._id, remaining);
    toast.success("Row removed");
  };

  const handleSaveAll = async () => {
    try {
      setSaving(true);
      const nonEmptyRows = rows.filter(
        (r) =>
          r.employeeName.trim() ||
          r.designation.trim() ||
          r.mobileNumber.trim() ||
          r.monthlySalary.trim() ||
          r.incentiveDetails.trim() ||
          r.joiningDate.trim()
      );
      const saved = await saveEmployeeSheetBulkApi(nonEmptyRows);
      setRows(saved.length > 0 ? saved : [createEmptyRow()]);
      toast.success("Employee Sheet saved successfully!");
    } catch {
      toast.error("Failed to save Employee Sheet");
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "S.No.",
      "Employee Name",
      "Designation",
      "Joining Date",
      "Monthly Salary",
      "Incentive Details",
      "Mobile Number",
      "Employee Status",
    ];
    const csvRows = rows.map((r, i) => [
      i + 1,
      `"${(r.employeeName || "").replace(/"/g, '""')}"`,
      `"${(r.designation || "").replace(/"/g, '""')}"`,
      `"${(r.joiningDate || "").replace(/"/g, '""')}"`,
      `"${(r.monthlySalary || "").replace(/"/g, '""')}"`,
      `"${(r.incentiveDetails || "").replace(/"/g, '""')}"`,
      `"${(r.mobileNumber || "").replace(/"/g, '""')}"`,
      `"${r.status || "Active"}"`,
    ]);
    const csv =
      "\uFEFF" + [headers.join(","), ...csvRows.map((r) => r.join(","))].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hoodly_employee_sheet_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 md:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl max-h-[90vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden"
        style={{
          backgroundColor: themeColors.surface,
          borderColor: themeColors.border,
          color: themeColors.text,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-5 py-4 border-b flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: themeColors.border }}
        >
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-600 text-white">
              <FaTable />
            </div>
            <div>
              <h2 className="text-lg font-bold leading-tight">
                Hoodly Employee Sheet
              </h2>
              <p className="text-xs opacity-70">
                Yaha directly apni team ka data bharein aur Save karein — data hamesha safe rahega.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleAddRow}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border"
              style={{
                borderColor: themeColors.border,
                backgroundColor: themeColors.background,
                color: themeColors.text,
              }}
            >
              <FaPlus /> Add Row
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
            >
              <FaFileCsv /> Export CSV
            </button>
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-50"
              style={{
                backgroundColor: themeColors.primary,
                color: themeColors.onPrimary,
              }}
            >
              <FaSave /> {saving ? "Saving..." : "Save Sheet"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg border hover:opacity-80"
              style={{ borderColor: themeColors.border }}
              title="Close"
            >
              <FaTimes />
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto p-4">
          {loading ? (
            <div className="py-12 text-center text-sm opacity-70">
              Loading Employee Sheet...
            </div>
          ) : (
            <table className="w-full text-xs border-collapse min-w-[920px]">
              <thead>
                <tr style={{ backgroundColor: themeColors.background }}>
                  {[
                    "S.No.",
                    "Employee Name",
                    "Designation",
                    "Joining Date",
                    "Monthly Salary",
                    "Incentive Details",
                    "Mobile Number",
                    "Employee Status",
                    "Action",
                  ].map((h) => (
                    <th
                      key={h}
                      className="border px-2.5 py-2 text-left font-semibold uppercase tracking-wide"
                      style={{ borderColor: themeColors.border }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr key={row._id || idx}>
                    <td
                      className="border px-2.5 py-1.5 text-center font-semibold"
                      style={{ borderColor: themeColors.border }}
                    >
                      {idx + 1}
                    </td>
                    <td className="border p-1" style={{ borderColor: themeColors.border }}>
                      <input
                        type="text"
                        value={row.employeeName}
                        onChange={(e) => handleCellChange(idx, "employeeName", e.target.value)}
                        placeholder="Full Name"
                        className="w-full px-2 py-1.5 rounded bg-transparent focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </td>
                    <td className="border p-1" style={{ borderColor: themeColors.border }}>
                      <input
                        type="text"
                        value={row.designation}
                        onChange={(e) => handleCellChange(idx, "designation", e.target.value)}
                        placeholder="e.g. Sales Executive"
                        className="w-full px-2 py-1.5 rounded bg-transparent focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </td>
                    <td className="border p-1" style={{ borderColor: themeColors.border }}>
                      <input
                        type="date"
                        value={row.joiningDate}
                        onChange={(e) => handleCellChange(idx, "joiningDate", e.target.value)}
                        className="w-full px-2 py-1.5 rounded bg-transparent focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </td>
                    <td className="border p-1" style={{ borderColor: themeColors.border }}>
                      <input
                        type="text"
                        value={row.monthlySalary}
                        onChange={(e) => handleCellChange(idx, "monthlySalary", e.target.value)}
                        placeholder="e.g. 15000"
                        className="w-full px-2 py-1.5 rounded bg-transparent focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </td>
                    <td className="border p-1" style={{ borderColor: themeColors.border }}>
                      <input
                        type="text"
                        value={row.incentiveDetails}
                        onChange={(e) => handleCellChange(idx, "incentiveDetails", e.target.value)}
                        placeholder="e.g. ₹100 per sub"
                        className="w-full px-2 py-1.5 rounded bg-transparent focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </td>
                    <td className="border p-1" style={{ borderColor: themeColors.border }}>
                      <input
                        type="tel"
                        value={row.mobileNumber}
                        onChange={(e) => handleCellChange(idx, "mobileNumber", e.target.value)}
                        placeholder="10-digit mobile"
                        className="w-full px-2 py-1.5 rounded bg-transparent focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </td>
                    <td className="border p-1" style={{ borderColor: themeColors.border }}>
                      <select
                        value={row.status || "Active"}
                        onChange={(e) => handleCellChange(idx, "status", e.target.value)}
                        className="w-full px-2 py-1.5 rounded border text-xs font-semibold"
                        style={{
                          borderColor: themeColors.border,
                          backgroundColor: themeColors.background,
                          color: row.status === "Inactive" ? "#dc2626" : "#16a34a",
                        }}
                      >
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </td>
                    <td
                      className="border px-2 py-1.5 text-center"
                      style={{ borderColor: themeColors.border }}
                    >
                      <button
                        type="button"
                        onClick={() => handleDeleteRow(idx)}
                        className="p-1.5 rounded text-red-500 hover:bg-red-50"
                        title="Delete Row"
                      >
                        <FaTrash />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
