// src/pages/AvailabilityPage.jsx
import { useEffect, useMemo, useState } from "react";
import {
  FaCalendarAlt,
  FaClock,
  FaSearch,
  FaSyncAlt,
  FaUser,
  FaMapMarkerAlt,
  FaBolt,
  FaCheck,
  FaTimes,
  FaPhoneAlt,
  FaPlus,
  FaTrash,
  FaUsers,
  FaEdit,
} from "react-icons/fa";
import { toast } from "sonner";
import { useTheme } from "../context/ThemeContext";
import {
  listAvailability,
  toggleUserAvailabilityApi,
  adminAddAvailabilityApi,
  adminUpdateAvailabilityApi,
  adminDeleteAvailabilityApi,
} from "../apis/availability";
import { listUsers } from "../apis/users";
import { listColonies } from "../apis/colonies";
import { listServiceCategories } from "../apis/serviceCategory";
import { listPlans } from "../apis/plans";

const fmtDateOnly = (d) => {
  if (!d) return "-";
  try {
    const dt = new Date(d);
    if (Number.isNaN(dt.getTime())) return "-";
    return dt.toLocaleDateString();
  } catch {
    return "-";
  }
};

const fmtDateTime = (d) => {
  if (!d) return "-";
  try {
    const dt = new Date(d);
    if (Number.isNaN(dt.getTime())) return "-";
    return `${dt.toLocaleDateString()} ${dt.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    })}`;
  } catch {
    return "-";
  }
};

export default function AvailabilityPage() {
  const { themeColors } = useTheme();

  const [activeTab, setActiveTab] = useState("providers"); // "providers" | "slots"
  const [items, setItems] = useState([]);
  const [providers, setProviders] = useState([]);
  const [colonies, setColonies] = useState([]);
  const [categories, setCategories] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Shared / Providers filters
  const [providerSearch, setProviderSearch] = useState(
    () => new URLSearchParams(window.location.search).get("q") || ""
  );
  const [providerPincode, setProviderPincode] = useState("all");
  const [providerCategory, setProviderCategory] = useState("all");
  const [providerAvailFilter, setProviderAvailFilter] = useState("all"); // all | has_slots | no_slots | available
  const [providerPage, setProviderPage] = useState(1);
  const PROVIDERS_PER_PAGE = 15;

  // Slots filters
  const [search, setSearch] = useState("");
  const [filterPincode, setFilterPincode] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterTatkal, setFilterTatkal] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  // Add / Edit Availability Modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingSlotId, setEditingSlotId] = useState(null);
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [savingSlot, setSavingSlot] = useState(false);
  const [colonySearch, setColonySearch] = useState("");
  const [slotForm, setSlotForm] = useState({
    availabilityType: "always",
    date: "",
    startDate: "",
    endDate: "",
    startTime: "09:00",
    endTime: "21:00",
    pincode: "",
    pincodesText: "",
    address: "",
    notes: "",
    isAvailable: true,
    colonyIds: [],
  });

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");
      const [availRes, usersRes, coloniesRes, catsRes, plansRes] = await Promise.all([
        listAvailability(),
        listUsers().catch(() => []),
        listColonies().catch(() => []),
        listServiceCategories().catch(() => []),
        listPlans().catch(() => []),
      ]);
      setItems(availRes || []);
      const allUsers = Array.isArray(usersRes) ? usersRes : usersRes?.users || [];
      setProviders(allUsers.filter((u) => u.role === "society service"));
      setColonies(Array.isArray(coloniesRes) ? coloniesRes : coloniesRes?.colonies || []);
      setCategories(Array.isArray(catsRes) ? catsRes : catsRes?.categories || []);
      setPlans(Array.isArray(plansRes) ? plansRes : plansRes?.plans || []);
    } catch (err) {
      const msg =
        err?.response?.data?.message || err?.message || "Failed to load availability.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const categoryNameMap = useMemo(() => {
    const map = {};
    (categories || []).forEach((c) => {
      if (c?._id) map[String(c._id)] = c.name;
    });
    return map;
  }, [categories]);

  const resolveCatName = (cat) => {
    if (!cat) return "-";
    if (typeof cat === "object") return cat.name || "-";
    return categoryNameMap[String(cat)] || String(cat);
  };

  // Map userId -> availability slots
  const slotsByUserId = useMemo(() => {
    const map = {};
    (items || []).forEach((a) => {
      const uid = String(a.user?._id || a.user?.id || a.user || "");
      if (!uid) return;
      if (!map[uid]) map[uid] = [];
      map[uid].push(a);
    });
    return map;
  }, [items]);

  const providerPincodes = useMemo(() => {
    const set = new Set();
    providers.forEach((p) => {
      if (p.pincode) set.add(String(p.pincode).trim());
    });
    return Array.from(set).sort();
  }, [providers]);

  const providerCategories = useMemo(() => {
    const set = new Set();
    providers.forEach((p) => {
      const name = resolveCatName(p.serviceCategory);
      if (name && name !== "-") set.add(name);
    });
    return Array.from(set).sort();
  }, [providers, categoryNameMap]);

  const filteredProviders = useMemo(() => {
    const q = providerSearch.trim().toLowerCase();
    return providers.filter((p) => {
      const uid = String(p._id || p.id);
      const userSlots = slotsByUserId[uid] || [];
      const catName = resolveCatName(p.serviceCategory);

      if (q) {
        const parts = [
          p.fullName,
          p.mobileNumber,
          p.whatsappNumber,
          p.registrationID,
          p.pincode,
          p.address,
          p.societyCode,
          catName,
        ]
          .filter(Boolean)
          .map((v) => String(v).toLowerCase());
        if (!parts.some((v) => v.includes(q))) return false;
      }

      if (providerPincode !== "all" && String(p.pincode || "").trim() !== providerPincode) {
        return false;
      }

      if (providerCategory !== "all" && catName !== providerCategory) {
        return false;
      }

      if (providerAvailFilter === "has_slots" && userSlots.length === 0) return false;
      if (providerAvailFilter === "no_slots" && userSlots.length > 0) return false;
      if (
        providerAvailFilter === "available" &&
        !userSlots.some((s) => s.isAvailable)
      ) {
        return false;
      }

      return true;
    });
  }, [
    providers,
    providerSearch,
    providerPincode,
    providerCategory,
    providerAvailFilter,
    slotsByUserId,
    categoryNameMap,
  ]);

  useEffect(() => {
    setProviderPage(1);
  }, [providerSearch, providerPincode, providerCategory, providerAvailFilter]);

  const providerTotalPages = Math.max(
    1,
    Math.ceil(filteredProviders.length / PROVIDERS_PER_PAGE)
  );
  const paginatedProviders = useMemo(() => {
    const start = (providerPage - 1) * PROVIDERS_PER_PAGE;
    return filteredProviders.slice(start, start + PROVIDERS_PER_PAGE);
  }, [filteredProviders, providerPage]);

  // Slots tab memos
  const slotPincodes = useMemo(() => {
    const set = new Set();
    items.forEach((a) => {
      if (a.pincode) set.add(String(a.pincode).trim());
      if (a.user?.pincode) set.add(String(a.user.pincode).trim());
      (a.colonies || []).forEach((c) => {
        if (c.pincode) set.add(String(c.pincode).trim());
      });
    });
    return Array.from(set).sort();
  }, [items]);

  const serviceCategories = useMemo(() => {
    const cats = items
      .map((a) => resolveCatName(a.user?.serviceCategory))
      .filter((n) => n && n !== "-");
    return Array.from(new Set(cats)).sort();
  }, [items, categoryNameMap]);

  const filteredItems = useMemo(() => {
    let list = items || [];
    const q = search.trim().toLowerCase();

    if (q) {
      list = list.filter((a) => {
        const u = a.user || {};
        const cols = a.colonies || [];
        const textParts = [
          u.fullName,
          u.mobileNumber,
          u.role,
          resolveCatName(u.serviceCategory),
          a.pincode,
          u.pincode,
          a.address,
          a.notes,
          ...cols.map((c) => c.name),
          ...cols.map((c) => c.city),
          ...cols.map((c) => c.pincode),
        ];
        return textParts
          .filter(Boolean)
          .map((v) => String(v).toLowerCase())
          .some((v) => v.includes(q));
      });
    }

    if (filterPincode !== "all") {
      list = list.filter((a) => {
        const pins = [
          a.pincode,
          a.user?.pincode,
          ...(a.colonies || []).map((c) => c.pincode),
        ]
          .filter(Boolean)
          .map((p) => String(p).trim());
        return pins.includes(filterPincode);
      });
    }

    if (filterCategory !== "all") {
      list = list.filter(
        (a) => resolveCatName(a.user?.serviceCategory) === filterCategory
      );
    }

    if (filterTatkal === "yes") {
      list = list.filter((a) => a.user?.tatkalEnabled === true);
    } else if (filterTatkal === "no") {
      list = list.filter((a) => !a.user?.tatkalEnabled);
    }

    if (filterStatus === "available") {
      list = list.filter((a) => a.isAvailable === true);
    } else if (filterStatus === "unavailable") {
      list = list.filter((a) => a.isAvailable === false);
    }

    return list;
  }, [
    items,
    search,
    filterPincode,
    filterCategory,
    filterTatkal,
    filterStatus,
    categoryNameMap,
  ]);

  const getSlotPincodes = (slot) => {
    const arr = Array.isArray(slot?.pincodes) ? slot.pincodes.map((p) => String(p).trim()).filter(Boolean) : [];
    if (arr.length > 0) return Array.from(new Set(arr));
    if (slot?.pincode) return [String(slot.pincode).trim()];
    return [];
  };

  const getProviderPinLimit = (provider) => {
    const planKey = String(provider?.activePlan || "free").toLowerCase();
    const matched = plans.find(
      (pl) => pl.userType === "society service" && String(pl.name || "").toLowerCase() === planKey
    );
    if (!matched) return null;
    const lim = matched.limits?.maxAvailabilityLocations;
    return lim === -1 ? "Unlimited" : lim ?? 1;
  };

  const openAddModal = (provider) => {
    setEditingSlotId(null);
    setSelectedProvider(provider);
    setColonySearch("");
    const regPin = provider.pincode ? String(provider.pincode).trim() : "";
    setSlotForm({
      availabilityType: "always",
      date: new Date().toISOString().slice(0, 10),
      startDate: new Date().toISOString().slice(0, 10),
      endDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      startTime: "09:00",
      endTime: "21:00",
      pincode: regPin,
      pincodesText: regPin,
      address: provider.address || "",
      notes: "",
      isAvailable: true,
      colonyIds: [],
    });
    setAddModalOpen(true);
  };

  const openEditModal = (slot) => {
    const u = slot.user || {};
    const pins = getSlotPincodes(slot);
    setEditingSlotId(slot._id);
    setSelectedProvider({
      _id: u._id || u.id || slot.user,
      fullName: u.fullName || "Provider",
      mobileNumber: u.mobileNumber || "",
      pincode: u.pincode || "",
      activePlan: u.activePlan || "free",
    });
    setColonySearch("");
    setSlotForm({
      availabilityType: slot.availabilityType || "always",
      date: slot.date ? new Date(slot.date).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
      startDate: slot.startDate ? new Date(slot.startDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
      endDate: slot.endDate ? new Date(slot.endDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
      startTime: slot.startTime || "09:00",
      endTime: slot.endTime || "21:00",
      pincode: pins[0] || "",
      pincodesText: pins.join(", "),
      address: slot.address || "",
      notes: slot.notes || "",
      isAvailable: slot.isAvailable !== false,
      colonyIds: (slot.colonies || []).map((c) => c._id || c.id || c),
    });
    setAddModalOpen(true);
  };

  const handleSaveSlot = async (e) => {
    e.preventDefault();
    if (!selectedProvider) return;
    if (!slotForm.startTime || !slotForm.endTime) {
      toast.error("Start time and End time are required");
      return;
    }
    try {
      setSavingSlot(true);
      const parsedPincodes = String(slotForm.pincodesText || "")
        .split(/[,\s]+/)
        .map((v) => v.trim())
        .filter(Boolean);
      const payload = {
        ...slotForm,
        pincodes: parsedPincodes,
        pincode: parsedPincodes[0] || slotForm.pincode || "",
      };
      if (editingSlotId) {
        const res = await adminUpdateAvailabilityApi(editingSlotId, payload);
        toast.success(res?.message || "Availability updated successfully!");
      } else {
        const res = await adminAddAvailabilityApi(
          selectedProvider._id || selectedProvider.id,
          payload
        );
        toast.success(res?.message || "Availability added successfully!");
      }
      setAddModalOpen(false);
      setEditingSlotId(null);
      await loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save availability");
    } finally {
      setSavingSlot(false);
    }
  };

  const handleToggleProviderAvailability = async (userId, nextVal) => {
    try {
      const res = await toggleUserAvailabilityApi(userId, nextVal);
      toast.success(res?.message || "Availability updated");
      await loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to toggle availability");
    }
  };

  const handleDeleteSlot = async (slotId) => {
    if (!window.confirm("Delete this availability slot?")) return;
    try {
      await adminDeleteAvailabilityApi(slotId);
      toast.success("Availability deleted");
      await loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to delete slot");
    }
  };

  const filteredModalColonies = useMemo(() => {
    const q = colonySearch.trim().toLowerCase();
    if (!q) return colonies;
    return colonies.filter((c) =>
      [c.name, c.city, c.pincode]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [colonies, colonySearch]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1
            className="text-xl md:text-2xl font-bold flex items-center gap-2"
            style={{ color: themeColors.text }}
          >
            <FaCalendarAlt />
            Availability Management
          </h1>
          <p className="text-xs md:text-sm opacity-75" style={{ color: themeColors.text }}>
            Sabhi Service Providers ko Pincode, Name, Mobile Number se search karein aur unki availability add/manage karein.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border p-0.5" style={{ borderColor: themeColors.border, backgroundColor: themeColors.surface }}>
            <button
              type="button"
              onClick={() => setActiveTab("providers")}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === "providers" ? "text-white shadow-sm" : "opacity-75"
              }`}
              style={
                activeTab === "providers"
                  ? { backgroundColor: themeColors.primary }
                  : { color: themeColors.text }
              }
            >
              <FaUsers /> Service Providers ({providers.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("slots")}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === "slots" ? "text-white shadow-sm" : "opacity-75"
              }`}
              style={
                activeTab === "slots"
                  ? { backgroundColor: themeColors.primary }
                  : { color: themeColors.text }
              }
            >
              <FaCalendarAlt /> Availability Slots ({items.length})
            </button>
          </div>

          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold border"
            style={{
              borderColor: themeColors.border,
              backgroundColor: themeColors.surface,
              color: themeColors.text,
            }}
          >
            <FaSyncAlt className="text-xs" />
            Refresh
          </button>
        </div>
      </div>

      {/* TAB 1: ALL SERVICE PROVIDERS */}
      {activeTab === "providers" && (
        <div
          className="rounded-xl border p-4 shadow-sm space-y-4"
          style={{
            borderColor: themeColors.border,
            backgroundColor: themeColors.surface,
          }}
        >
          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <FaSearch
                className="absolute left-3 top-1/2 -translate-y-1/2 text-xs opacity-60"
                style={{ color: themeColors.text }}
              />
              <input
                type="text"
                value={providerSearch}
                onChange={(e) => setProviderSearch(e.target.value)}
                placeholder="Search by provider name, mobile, pincode, ID, address..."
                className="w-full pl-8 pr-3 py-2 rounded-lg border text-xs md:text-sm focus:outline-none"
                style={{
                  borderColor: themeColors.border,
                  backgroundColor: themeColors.background,
                  color: themeColors.text,
                }}
              />
            </div>

            <div className="md:col-span-2">
              <select
                value={providerPincode}
                onChange={(e) => setProviderPincode(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border text-xs md:text-sm"
                style={{
                  borderColor: themeColors.border,
                  backgroundColor: themeColors.background,
                  color: themeColors.text,
                }}
              >
                <option value="all">All Pincodes</option>
                {providerPincodes.map((pin) => (
                  <option key={pin} value={pin}>
                    {pin}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                value={providerCategory}
                onChange={(e) => setProviderCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border text-xs md:text-sm"
                style={{
                  borderColor: themeColors.border,
                  backgroundColor: themeColors.background,
                  color: themeColors.text,
                }}
              >
                <option value="all">All Service Categories</option>
                {providerCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={providerAvailFilter}
                onChange={(e) => setProviderAvailFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border text-xs md:text-sm"
                style={{
                  borderColor: themeColors.border,
                  backgroundColor: themeColors.background,
                  color: themeColors.text,
                }}
              >
                <option value="all">All Status ({filteredProviders.length})</option>
                <option value="has_slots">Has Slots</option>
                <option value="no_slots">No Slots Yet</option>
                <option value="available">Available Now</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm" style={{ color: themeColors.text }}>
              Loading service providers...
            </div>
          ) : error ? (
            <div className="py-8 text-center text-sm text-red-500">{error}</div>
          ) : filteredProviders.length === 0 ? (
            <div className="py-10 text-center text-sm opacity-75" style={{ color: themeColors.text }}>
              No service providers match your search/filters.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ backgroundColor: themeColors.background + "40" }}>
                      {["Provider", "Category", "Contact", "Pincode & Address", "Availability", "Actions"].map(
                        (h) => (
                          <th
                            key={h}
                            className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide"
                            style={{ color: themeColors.text }}
                          >
                            {h}
                          </th>
                        )
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedProviders.map((p) => {
                      const uid = String(p._id || p.id);
                      const userSlots = slotsByUserId[uid] || [];
                      const isAvail = userSlots.some((s) => s.isAvailable);
                      return (
                        <tr
                          key={uid}
                          className="border-t"
                          style={{ borderColor: themeColors.border }}
                        >
                          <td className="px-3 py-2.5" style={{ color: themeColors.text }}>
                            <div className="font-semibold text-xs md:text-sm">{p.fullName || "-"}</div>
                            <div className="text-[11px] opacity-70">{p.registrationID || ""}</div>
                          </td>
                          <td className="px-3 py-2.5 text-xs" style={{ color: themeColors.text }}>
                            <span className="px-2 py-0.5 rounded-full border text-[11px] font-medium">
                              {resolveCatName(p.serviceCategory)}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-xs" style={{ color: themeColors.text }}>
                            <div>{p.mobileNumber || "-"}</div>
                            {p.whatsappNumber && (
                              <div className="text-[10.5px] opacity-70">WA: {p.whatsappNumber}</div>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-xs max-w-[240px]" style={{ color: themeColors.text }}>
                            <div className="font-semibold">PIN: {p.pincode || "-"}</div>
                            <div className="truncate opacity-75 text-[11px]" title={p.address}>
                              {p.address || "-"}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-xs">
                            <div className="flex flex-col gap-1">
                              <span
                                className={`inline-flex w-fit items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                  userSlots.length === 0
                                    ? "bg-gray-100 text-gray-600"
                                    : isAvail
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-red-50 text-red-600"
                                }`}
                              >
                                {userSlots.length === 0
                                  ? "No Slots"
                                  : isAvail
                                  ? `Available (${userSlots.length})`
                                  : `Unavailable (${userSlots.length})`}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-xs">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openAddModal(p)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-white"
                                style={{ backgroundColor: themeColors.primary }}
                              >
                                <FaPlus className="text-[10px]" /> Add Availability
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleProviderAvailability(uid, !isAvail)
                                }
                                className="px-2 py-1.5 rounded-lg border text-[11px] font-semibold"
                                style={{
                                  borderColor: themeColors.border,
                                  color: isAvail ? "#DC2626" : "#16A34A",
                                }}
                              >
                                {isAvail ? "Set Off" : "Set On"}
                              </button>
                              {userSlots.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSearch(String(p.mobileNumber || p.fullName || ""));
                                    setActiveTab("slots");
                                  }}
                                  className="px-2 py-1.5 rounded-lg border text-[11px] font-medium"
                                  style={{
                                    borderColor: themeColors.border,
                                    color: themeColors.text,
                                  }}
                                >
                                  View ({userSlots.length})
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between pt-2 text-xs" style={{ color: themeColors.text }}>
                <span>
                  Showing {(providerPage - 1) * PROVIDERS_PER_PAGE + 1}–
                  {Math.min(providerPage * PROVIDERS_PER_PAGE, filteredProviders.length)} of{" "}
                  {filteredProviders.length} providers
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={providerPage <= 1}
                    onClick={() => setProviderPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1 rounded border disabled:opacity-40"
                    style={{ borderColor: themeColors.border }}
                  >
                    Prev
                  </button>
                  <span>
                    {providerPage} / {providerTotalPages}
                  </span>
                  <button
                    type="button"
                    disabled={providerPage >= providerTotalPages}
                    onClick={() =>
                      setProviderPage((p) => Math.min(providerTotalPages, p + 1))
                    }
                    className="px-3 py-1 rounded border disabled:opacity-40"
                    style={{ borderColor: themeColors.border }}
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: AVAILABILITY SLOTS */}
      {activeTab === "slots" && (
        <>
          <div
            className="rounded-xl border p-4 shadow-sm space-y-3"
            style={{
              borderColor: themeColors.border,
              backgroundColor: themeColors.surface,
            }}
          >
            <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
              <div className="relative flex-1">
                <FaSearch
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-xs opacity-60"
                  style={{ color: themeColors.text }}
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, mobile, pincode, service category, colony, notes..."
                  className="w-full pl-8 pr-3 py-2 rounded-lg border text-xs md:text-sm focus:outline-none"
                  style={{
                    borderColor: themeColors.border,
                    backgroundColor: themeColors.background,
                    color: themeColors.text,
                  }}
                />
              </div>

              <div className="text-xs text-right opacity-80" style={{ color: themeColors.text }}>
                <div>Total: {items.length}</div>
                <div>Filtered: {filteredItems.length}</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={filterPincode}
                onChange={(e) => setFilterPincode(e.target.value)}
                className="px-3 py-2 rounded-lg border text-xs md:text-sm"
                style={{
                  borderColor: themeColors.border,
                  backgroundColor: themeColors.background,
                  color: themeColors.text,
                }}
              >
                <option value="all">All Pincodes</option>
                {slotPincodes.map((pin) => (
                  <option key={pin} value={pin}>
                    {pin}
                  </option>
                ))}
              </select>

              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="px-3 py-2 rounded-lg border text-xs md:text-sm"
                style={{
                  borderColor: themeColors.border,
                  backgroundColor: themeColors.background,
                  color: themeColors.text,
                }}
              >
                <option value="all">All Service Categories</option>
                {serviceCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                value={filterTatkal}
                onChange={(e) => setFilterTatkal(e.target.value)}
                className="px-3 py-2 rounded-lg border text-xs md:text-sm"
                style={{
                  borderColor: themeColors.border,
                  backgroundColor: themeColors.background,
                  color: themeColors.text,
                }}
              >
                <option value="all">Tatkal: All</option>
                <option value="yes">Tatkal Only</option>
                <option value="no">Non-Tatkal</option>
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 rounded-lg border text-xs md:text-sm"
                style={{
                  borderColor: themeColors.border,
                  backgroundColor: themeColors.background,
                  color: themeColors.text,
                }}
              >
                <option value="all">All Status</option>
                <option value="available">Available Only</option>
                <option value="unavailable">Unavailable Only</option>
              </select>
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div
              className="rounded-xl border p-8 text-center text-sm"
              style={{
                borderColor: themeColors.border,
                backgroundColor: themeColors.surface,
                color: themeColors.text,
              }}
            >
              No availability records match your filters.
            </div>
          ) : (
            <div
              className="rounded-xl border shadow-sm overflow-hidden"
              style={{
                borderColor: themeColors.border,
                backgroundColor: themeColors.surface,
              }}
            >
              <div className="overflow-x-auto">
                <table className="w-full text-xs md:text-sm">
                  <thead>
                    <tr style={{ backgroundColor: themeColors.background + "60" }}>
                      {[
                        "Provider Name",
                        "Business Name",
                        "Phone Number",
                        "Registered PIN Code",
                        "Availability PIN Codes",
                        "Availability Societies",
                        "Status",
                        "Actions",
                      ].map((h) => (
                        <th
                          key={h}
                          className="px-3 py-2.5 text-left text-[11px] font-bold uppercase tracking-wide whitespace-nowrap"
                          style={{ color: themeColors.text }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredItems.map((slot) => {
                      const u = slot.user || {};
                      const uid = String(u._id || u.id || slot.user || "");
                      const cols = slot.colonies || [];
                      const pins = getSlotPincodes(slot);
                      const dateLabel =
                        slot.availabilityType === "always"
                          ? "Always"
                          : slot.availabilityType === "range"
                          ? `${fmtDateOnly(slot.startDate)} – ${fmtDateOnly(slot.endDate)}`
                          : fmtDateOnly(slot.date);

                      return (
                        <tr
                          key={slot._id}
                          className="border-t align-top"
                          style={{ borderColor: themeColors.border, color: themeColors.text }}
                        >
                          <td className="px-3 py-2.5">
                            <div className="font-semibold text-xs">{u.fullName || "Unknown"}</div>
                            <div className="text-[10.5px] opacity-70">
                              {dateLabel} • {slot.startTime} - {slot.endTime}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-xs">
                            <div className="font-medium">{resolveCatName(u.serviceCategory)}</div>
                            {u.tatkalEnabled && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-semibold mt-0.5">
                                <FaBolt className="text-[9px]" /> Tatkal
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-xs whitespace-nowrap">
                            {u.mobileNumber ? (
                              <a href={`tel:${u.mobileNumber}`} className="font-semibold text-blue-600 hover:underline">
                                {u.mobileNumber}
                              </a>
                            ) : (
                              "-"
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-xs font-semibold">
                            {u.pincode || "-"}
                          </td>
                          <td className="px-3 py-2.5 text-xs max-w-[200px]">
                            {pins.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {pins.map((pin) => (
                                  <span
                                    key={pin}
                                    className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700"
                                  >
                                    {pin}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="opacity-60">-</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-xs max-w-[240px]">
                            {cols.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {cols.map((c) => (
                                  <span
                                    key={c._id}
                                    className="px-2 py-0.5 rounded-full text-[10.5px] border"
                                    style={{ borderColor: themeColors.border, backgroundColor: themeColors.background }}
                                  >
                                    {c.name} ({c.pincode})
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="opacity-70">{slot.address || "All in PIN"}</span>
                            )}
                            {slot.notes && (
                              <div className="text-[10.5px] opacity-70 mt-1">Note: {slot.notes}</div>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-xs whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                slot.isAvailable ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"
                              }`}
                            >
                              {slot.isAvailable ? "Available" : "Unavailable"}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-xs whitespace-nowrap">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditModal(slot)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded border font-semibold hover:opacity-80"
                                style={{ borderColor: themeColors.border }}
                              >
                                <FaEdit className="text-[10px]" /> Edit
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleProviderAvailability(uid, !slot.isAvailable)
                                }
                                className="px-2 py-1 rounded border font-semibold"
                                style={{
                                  borderColor: themeColors.border,
                                  color: slot.isAvailable ? "#DC2626" : "#16A34A",
                                }}
                              >
                                {slot.isAvailable ? "Set Off" : "Set On"}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteSlot(slot._id)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-red-50 text-red-600 font-semibold hover:bg-red-100"
                              >
                                <FaTrash className="text-[10px]" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* ADD AVAILABILITY MODAL */}
      {addModalOpen && selectedProvider && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div
            className="w-full max-w-lg rounded-2xl border shadow-xl max-h-[90vh] overflow-y-auto"
            style={{
              backgroundColor: themeColors.surface,
              borderColor: themeColors.border,
              color: themeColors.text,
            }}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b" style={{ borderColor: themeColors.border }}>
              <div>
                <h3 className="font-bold text-base">
                  {editingSlotId ? "Edit Availability" : "Add Availability"}
                </h3>
                <p className="text-xs opacity-75">
                  {selectedProvider.fullName} • {selectedProvider.mobileNumber} • Registered PIN:{" "}
                  {selectedProvider.pincode || "-"}
                  {getProviderPinLimit(selectedProvider) !== null &&
                    ` • Plan PIN Limit: ${getProviderPinLimit(selectedProvider)}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="p-1.5 rounded-lg hover:opacity-75"
              >
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleSaveSlot} className="p-5 space-y-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Availability Type</label>
                <select
                  value={slotForm.availabilityType}
                  onChange={(e) =>
                    setSlotForm((f) => ({ ...f, availabilityType: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border"
                  style={{
                    borderColor: themeColors.border,
                    backgroundColor: themeColors.background,
                    color: themeColors.text,
                  }}
                >
                  <option value="always">Always Available (Permanent)</option>
                  <option value="single">Specific Single Date</option>
                  <option value="range">Date Range</option>
                </select>
              </div>

              {slotForm.availabilityType === "single" && (
                <div>
                  <label className="font-semibold block mb-1">Date</label>
                  <input
                    type="date"
                    value={slotForm.date}
                    onChange={(e) => setSlotForm((f) => ({ ...f, date: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border"
                    style={{
                      borderColor: themeColors.border,
                      backgroundColor: themeColors.background,
                      color: themeColors.text,
                    }}
                    required
                  />
                </div>
              )}

              {slotForm.availabilityType === "range" && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold block mb-1">Start Date</label>
                    <input
                      type="date"
                      value={slotForm.startDate}
                      onChange={(e) =>
                        setSlotForm((f) => ({ ...f, startDate: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-lg border"
                      style={{
                        borderColor: themeColors.border,
                        backgroundColor: themeColors.background,
                        color: themeColors.text,
                      }}
                      required
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">End Date</label>
                    <input
                      type="date"
                      value={slotForm.endDate}
                      onChange={(e) =>
                        setSlotForm((f) => ({ ...f, endDate: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-lg border"
                      style={{
                        borderColor: themeColors.border,
                        backgroundColor: themeColors.background,
                        color: themeColors.text,
                      }}
                      required
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block mb-1">Start Time</label>
                  <input
                    type="time"
                    value={slotForm.startTime}
                    onChange={(e) =>
                      setSlotForm((f) => ({ ...f, startTime: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border"
                    style={{
                      borderColor: themeColors.border,
                      backgroundColor: themeColors.background,
                      color: themeColors.text,
                    }}
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">End Time</label>
                  <input
                    type="time"
                    value={slotForm.endTime}
                    onChange={(e) =>
                      setSlotForm((f) => ({ ...f, endTime: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border"
                    style={{
                      borderColor: themeColors.border,
                      backgroundColor: themeColors.background,
                      color: themeColors.text,
                    }}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block mb-1">
                    Availability PIN Codes (Multiple, comma-separated)
                  </label>
                  <input
                    type="text"
                    value={slotForm.pincodesText}
                    onChange={(e) =>
                      setSlotForm((f) => ({ ...f, pincodesText: e.target.value }))
                    }
                    placeholder="e.g. 226030, 226002, 226010"
                    className="w-full px-3 py-2 rounded-lg border"
                    style={{
                      borderColor: themeColors.border,
                      backgroundColor: themeColors.background,
                      color: themeColors.text,
                    }}
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Address / Area</label>
                  <input
                    type="text"
                    value={slotForm.address}
                    onChange={(e) =>
                      setSlotForm((f) => ({ ...f, address: e.target.value }))
                    }
                    placeholder="Area / Society"
                    className="w-full px-3 py-2 rounded-lg border"
                    style={{
                      borderColor: themeColors.border,
                      backgroundColor: themeColors.background,
                      color: themeColors.text,
                    }}
                  />
                </div>
              </div>

              {colonies.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold">
                      Colonies / Societies (Optional - {slotForm.colonyIds.length} selected)
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const filteredIds = filteredModalColonies.map((c) => c._id || c.id);
                          setSlotForm((f) => ({
                            ...f,
                            colonyIds: Array.from(new Set([...f.colonyIds, ...filteredIds])),
                          }));
                        }}
                        className="text-[11px] font-semibold underline"
                        style={{ color: themeColors.primary }}
                      >
                        Select All ({filteredModalColonies.length})
                      </button>
                      {slotForm.colonyIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSlotForm((f) => ({ ...f, colonyIds: [] }))}
                          className="text-[11px] font-semibold text-red-500 underline"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    type="text"
                    value={colonySearch}
                    onChange={(e) => setColonySearch(e.target.value)}
                    placeholder="Search colony by name or pincode..."
                    className="w-full px-3 py-1.5 rounded-lg border mb-1.5"
                    style={{
                      borderColor: themeColors.border,
                      backgroundColor: themeColors.background,
                      color: themeColors.text,
                    }}
                  />
                  <div
                    className="max-h-32 overflow-y-auto border rounded-lg p-2 space-y-1"
                    style={{ borderColor: themeColors.border }}
                  >
                    {filteredModalColonies.map((c) => {
                      const cid = c._id || c.id;
                      const checked = slotForm.colonyIds.includes(cid);
                      return (
                        <label key={cid} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSlotForm((f) => ({
                                ...f,
                                colonyIds: checked
                                  ? f.colonyIds.filter((x) => x !== cid)
                                  : [...f.colonyIds, cid],
                              }))
                            }
                          />
                          <span>
                            {c.name} ({c.pincode})
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <label className="font-semibold block mb-1">Notes (Optional)</label>
                <input
                  type="text"
                  value={slotForm.notes}
                  onChange={(e) => setSlotForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="e.g. Available for emergency & home visits"
                  className="w-full px-3 py-2 rounded-lg border"
                  style={{
                    borderColor: themeColors.border,
                    backgroundColor: themeColors.background,
                    color: themeColors.text,
                  }}
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={slotForm.isAvailable}
                  onChange={(e) =>
                    setSlotForm((f) => ({ ...f, isAvailable: e.target.checked }))
                  }
                />
                <span className="font-semibold">Mark as Currently Available</span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t" style={{ borderColor: themeColors.border }}>
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-4 py-2 rounded-lg border font-semibold"
                  style={{ borderColor: themeColors.border }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSlot}
                  className="px-4 py-2 rounded-lg text-white font-semibold"
                  style={{ backgroundColor: themeColors.primary }}
                >
                  {savingSlot ? "Saving..." : "Save Availability"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
