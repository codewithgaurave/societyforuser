import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { FaPlus, FaEdit, FaTrash, FaSearch, FaSyncAlt, FaDownload } from "react-icons/fa";
import { useTheme } from "../context/ThemeContext";
import {
  listSubscriptions,
  createSubscription,
  updateSubscription,
  deleteSubscription,
} from "../apis/subscriptions";
import { listUsers } from "../apis/users";
import { getAllEmployees } from "../apis/employees";
import Swal from "sweetalert2";

const fmtDate = (d) => {
  if (!d) return "-";
  try {
    return new Date(d).toLocaleDateString();
  } catch {
    return "-";
  }
};

const emptyForm = {
  user: "",
  plan: "free",
  userType: "society member",
  status: "active",
  price: 0,
  startDate: new Date().toISOString().split('T')[0],
  endDate: "",
  empCode: "",
};

export default function SubscriptionManagementPage() {
  const { themeColors } = useTheme();

  const [subscriptions, setSubscriptions] = useState([]);
  const [users, setUsers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [filterPlan, setFilterPlan] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterEmpCode, setFilterEmpCode] = useState("all");
  const [renewalDays, setRenewalDays] = useState("");

  const [form, setForm] = useState(emptyForm);
  const [mode, setMode] = useState("create");
  const [editingId, setEditingId] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");
      const [subsList, usersList, empList] = await Promise.all([
        listSubscriptions(),
        listUsers(),
        getAllEmployees().catch(() => []),
      ]);
      setSubscriptions(subsList || []);
      setUsers(usersList || []);
      setEmployees(empList || []);
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || "Failed to load data.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateModal = () => {
    setMode("create");
    setForm(emptyForm);
    setEditingId(null);
    setIsModalOpen(true);
  };

  const openEditModal = (sub) => {
    setMode("edit");
    setEditingId(sub._id);
    setForm({
      user: sub.user?._id || sub.user,
      plan: sub.plan || "free",
      userType: sub.userType || "society member",
      status: sub.status || "active",
      price: sub.price || 0,
      startDate: sub.startDate ? new Date(sub.startDate).toISOString().split('T')[0] : "",
      endDate: sub.endDate ? new Date(sub.endDate).toISOString().split('T')[0] : "",
      empCode: sub.empCode || "",
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.user || !form.plan || !form.userType) {
      toast.error("User, Plan, and User Type are required.");
      return;
    }
    
    setSaving(true);
    try {
      if (mode === "create") {
        await createSubscription(form);
        toast.success("Subscription created successfully!");
      } else {
        await updateSubscription(editingId, form);
        toast.success("Subscription updated successfully!");
      }
      closeModal();
      loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to save subscription.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const res = await Swal.fire({
      title: "Are you sure?",
      text: "You won't be able to revert this!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it!",
      cancelButtonText: "Cancel",
    });

    if (res.isConfirmed) {
      try {
        await deleteSubscription(id);
        toast.success("Subscription deleted.");
        loadData();
      } catch (err) {
        toast.error(err?.response?.data?.message || err?.message || "Failed to delete.");
      }
    }
  };

  // Employee subscription count map
  const empSubCounts = useMemo(() => {
    const counts = {};
    (subscriptions || []).forEach((s) => {
      if (s.empCode) {
        counts[s.empCode] = (counts[s.empCode] || 0) + 1;
      }
    });
    return counts;
  }, [subscriptions]);

  const filteredSubs = subscriptions.filter((sub) => {
    const searchLower = search.trim().toLowerCase();
    const userName = String(sub.user?.fullName ?? "").toLowerCase();
    const userPhone = String(sub.user?.mobileNumber ?? "").toLowerCase();
    const empCodeStr = String(sub.empCode ?? "").toLowerCase();
    const empNameStr = String(sub.onboardedBy?.name ?? "").toLowerCase();
    const statusStr = String(sub.status ?? "").toLowerCase();
    const planStr = String(sub.plan ?? "").toLowerCase();
    const societyCodeStr = String(sub.user?.societyCode ?? "").toLowerCase();
    const pincodeStr = String(sub.user?.pincode ?? "").toLowerCase();

    const matchesSearch =
      !searchLower ||
      userName.includes(searchLower) ||
      userPhone.includes(searchLower) ||
      empCodeStr.includes(searchLower) ||
      empNameStr.includes(searchLower) ||
      statusStr.includes(searchLower) ||
      planStr.includes(searchLower) ||
      societyCodeStr.includes(searchLower) ||
      pincodeStr.includes(searchLower);

    const matchesPlan = filterPlan === "all" ? true : sub.plan === filterPlan;
    const matchesStatus = filterStatus === "all" ? true : statusStr === filterStatus;
    const matchesEmp = filterEmpCode === "all" ? true : (sub.empCode || "") === filterEmpCode;

    let matchesRenewalDays = true;
    if (String(renewalDays).trim() !== "") {
      const maxDays = Number(renewalDays);
      if (!Number.isNaN(maxDays) && maxDays >= 0) {
        if (!sub.endDate || sub.plan === "free") {
          matchesRenewalDays = false;
        } else {
          const diffDays = Math.ceil((new Date(sub.endDate) - new Date()) / (1000 * 60 * 60 * 24));
          matchesRenewalDays = diffDays >= 0 && diffDays <= maxDays;
        }
      }
    }

    return matchesSearch && matchesPlan && matchesStatus && matchesEmp && matchesRenewalDays;
  });

  const handleExportCsv = () => {
    if (!filteredSubs.length) {
      toast.error("No subscriptions found to export");
      return;
    }
    const headers = ["S.No.", "User Name", "Mobile", "Role", "Plan", "Price", "Status", "Employee Code", "Employee Name", "Start Date", "End Date"];
    const escapeCsv = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = filteredSubs.map((s, idx) => [
      idx + 1,
      escapeCsv(s.user?.fullName || "Unknown"),
      escapeCsv(s.user?.mobileNumber || ""),
      escapeCsv(s.userType || ""),
      escapeCsv(s.plan || ""),
      escapeCsv(s.price ?? 0),
      escapeCsv(s.status || ""),
      escapeCsv(s.empCode || "-"),
      escapeCsv(s.onboardedBy?.name || "-"),
      escapeCsv(fmtDate(s.startDate)),
      escapeCsv(fmtDate(s.endDate)),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `subscriptions_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("Subscriptions CSV exported!");
  };

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6" style={{ backgroundColor: themeColors.bgSecondary, minHeight: "100vh" }}>
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Subscription Management</h1>
          <p className="text-gray-500 text-sm mt-1">Manage user plans and subscriptions</p>
        </div>
        <div className="flex gap-3 w-full md:w-auto">
          <button
            onClick={loadData}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl transition-all font-medium text-sm"
          >
            <FaSyncAlt className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            onClick={handleExportCsv}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-sm transition-all font-medium text-sm"
          >
            <FaDownload />
            Export CSV
          </button>
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 px-4 py-2 text-white rounded-xl shadow-md transition-all font-medium text-sm hover:shadow-lg"
            style={{ backgroundColor: themeColors.primary }}
          >
            <FaPlus />
            Add Subscription
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by User Name, Phone, Status, or Employee Code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:border-transparent outline-none transition-all text-sm"
            style={{ focusRing: themeColors.primary }}
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 outline-none transition-all text-sm"
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="expired">Expired</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select
          value={filterPlan}
          onChange={(e) => setFilterPlan(e.target.value)}
          className="px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 outline-none transition-all text-sm"
        >
          <option value="all">All Plans</option>
          <option value="free">Free</option>
          <option value="starter">Starter</option>
          <option value="basic">Basic</option>
          <option value="pro">Pro</option>
          <option value="premium">Premium</option>
          <option value="plus">Plus</option>
        </select>
        <div className="flex gap-2">
          <select
            value={filterEmpCode}
            onChange={(e) => setFilterEmpCode(e.target.value)}
            className="flex-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 outline-none transition-all text-sm"
          >
            <option value="all">All Employees</option>
            {employees.map((emp) => (
              <option key={emp._id} value={emp.empCode}>
                {emp.empCode} ({empSubCounts[emp.empCode] || 0})
              </option>
            ))}
          </select>
          <input
            type="number"
            min="0"
            value={renewalDays}
            onChange={(e) => setRenewalDays(e.target.value)}
            placeholder="Renewal in Days (e.g. 3, 5)"
            title="Show plans expiring within N days (e.g. 3 or 5)"
            className="w-44 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none text-sm"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="bg-gray-50/80 text-gray-700 uppercase font-semibold border-b border-gray-100 text-xs">
              <tr>
                <th className="px-4 py-4">S.No.</th>
                <th className="px-6 py-4">User</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-6 py-4">Plan</th>
                <th className="px-6 py-4">Employee Code</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Dates</th>
                <th className="px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr>
                  <td colSpan="8" className="px-6 py-8 text-center text-gray-500">
                    <div className="flex flex-col items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2" style={{ borderColor: themeColors.primary }}></div>
                      <span className="mt-2 text-sm">Loading subscriptions...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredSubs.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-8 text-center text-gray-500 bg-gray-50/30">
                    No subscriptions found.
                  </td>
                </tr>
              ) : (
                filteredSubs.map((sub, idx) => (
                  <tr key={sub._id} className="hover:bg-blue-50/30 transition-colors group">
                    <td className="px-4 py-4 text-xs font-semibold text-gray-700">{idx + 1}</td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-800">{sub.user?.fullName || "Unknown"}</div>
                      <div className="text-xs text-gray-500 mt-1">{sub.user?.mobileNumber || ""}</div>
                    </td>
                    <td className="px-6 py-4 capitalize">{sub.userType}</td>
                    <td className="px-6 py-4 capitalize font-semibold" style={{ color: themeColors.primary }}>
                      {sub.plan}
                    </td>
                    <td className="px-6 py-4">
                      {sub.empCode ? (
                        <div>
                          <span className="font-mono text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 rounded-md">
                            {sub.empCode}
                          </span>
                          {sub.onboardedBy?.name && (
                            <div className="text-xs text-gray-500 mt-1">{sub.onboardedBy.name}</div>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                        sub.status === "active" ? "bg-green-100 text-green-700" :
                        sub.status === "cancelled" ? "bg-red-100 text-red-700" :
                        "bg-yellow-100 text-yellow-700"
                      }`}>
                        {sub.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-xs">
                        <div><span className="font-medium">Start:</span> {fmtDate(sub.startDate)}</div>
                        <div className="mt-1"><span className="font-medium">End:</span> {fmtDate(sub.endDate)}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => openEditModal(sub)}
                          className="p-1.5 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <FaEdit size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(sub._id)}
                          className="p-1.5 text-red-600 hover:bg-red-100 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <FaTrash size={16} />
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

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-fade-in-up">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h3 className="text-lg font-bold text-gray-800">
                {mode === "create" ? "Add New Subscription" : "Edit Subscription"}
              </h3>
              <button
                onClick={closeModal}
                className="text-gray-400 hover:text-gray-600 p-2 rounded-full hover:bg-gray-100 transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">User *</label>
                <select
                  name="user"
                  value={form.user}
                  onChange={handleFormChange}
                  disabled={mode === "edit"}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:border-transparent outline-none text-sm"
                  style={{ focusRing: themeColors.primary }}
                >
                  <option value="">-- Select User --</option>
                  {users.map((u) => (
                    <option key={u._id} value={u._id}>{u.fullName} ({u.mobileNumber})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Role *</label>
                  <select
                    name="userType"
                    value={form.userType}
                    onChange={handleFormChange}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-xl outline-none text-sm"
                  >
                    <option value="society member">Society Member</option>
                    <option value="society service">Society Service (Worker)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Plan *</label>
                  <select
                    name="plan"
                    value={form.plan}
                    onChange={handleFormChange}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-xl outline-none text-sm"
                  >
                    <option value="free">Free</option>
                    <option value="starter">Starter</option>
                    <option value="basic">Basic</option>
                    <option value="pro">Pro</option>
                    <option value="premium">Premium</option>
                    <option value="plus">Plus</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status *</label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleFormChange}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-xl outline-none text-sm"
                  >
                    <option value="active">Active</option>
                    <option value="expired">Expired</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Price (₹)</label>
                  <input
                    type="number"
                    name="price"
                    value={form.price}
                    onChange={handleFormChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-xl outline-none text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    name="startDate"
                    value={form.startDate}
                    onChange={handleFormChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-xl outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                  <input
                    type="date"
                    name="endDate"
                    value={form.endDate}
                    onChange={handleFormChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-xl outline-none text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Employee Code (Optional)</label>
                <select
                  name="empCode"
                  value={form.empCode}
                  onChange={handleFormChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl outline-none text-sm"
                >
                  <option value="">-- Direct / No Employee Code --</option>
                  {employees.map((emp) => (
                    <option key={emp._id} value={emp.empCode}>
                      {emp.empCode} - {emp.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-5 py-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors font-medium text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-white rounded-xl shadow-md transition-all font-medium text-sm hover:shadow-lg disabled:opacity-70 flex items-center gap-2"
                  style={{ backgroundColor: themeColors.primary }}
                >
                  {saving && <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>}
                  {saving ? "Saving..." : "Save Subscription"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
