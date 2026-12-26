import { useEffect, useMemo, useState } from "react";
import { useTheme } from "../context/ThemeContext";
import { toast } from "sonner";
import {
  listMainCategories,
  reorderMainCategoryServicesApi,
} from "../apis/mainCategory";
import { listServiceCategories } from "../apis/serviceCategory";
import { listUsers, reorderProvidersApi } from "../apis/users";
import {
  FaArrowUp,
  FaArrowDown,
  FaSave,
  FaSortNumericDown,
  FaUserMd,
  FaLayerGroup,
  FaSyncAlt,
} from "react-icons/fa";

export default function SequencingPage() {
  const { themeColors } = useTheme();
  const [activeTab, setActiveTab] = useState("providers"); // "providers" | "services"
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [mainCategories, setMainCategories] = useState([]);
  const [serviceCategories, setServiceCategories] = useState([]);
  const [allProviders, setAllProviders] = useState([]);

  // Tab 1: Providers Sequencing state
  const [selectedMainIdForProv, setSelectedMainIdForProv] = useState("all");
  const [selectedSubCatId, setSelectedSubCatId] = useState("");
  const [orderedProviders, setOrderedProviders] = useState([]);

  // Tab 2: Services Sequencing state
  const [selectedMainIdForSvc, setSelectedMainIdForSvc] = useState("");
  const [orderedServices, setOrderedServices] = useState([]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [mainRes, svcRes, usersRes] = await Promise.all([
        listMainCategories(),
        listServiceCategories(),
        listUsers(),
      ]);

      const mains = Array.isArray(mainRes)
        ? mainRes
        : mainRes?.mainCategories || mainRes?.data || [];
      const svcs = Array.isArray(svcRes)
        ? svcRes
        : svcRes?.categories || svcRes?.data || [];
      const users = Array.isArray(usersRes) ? usersRes : usersRes?.users || [];
      const providers = users.filter((u) => u.role === "society service");

      setMainCategories(mains);
      setServiceCategories(svcs);
      setAllProviders(providers);

      if (mains.length > 0 && !selectedMainIdForSvc) {
        setSelectedMainIdForSvc(mains[0]._id || mains[0].id);
      }
      if (svcs.length > 0 && !selectedSubCatId) {
        setSelectedSubCatId(svcs[0]._id || svcs[0].id);
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load sequencing data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Subcategories filtered by selectedMainIdForProv
  const availableSubCategories = useMemo(() => {
    if (selectedMainIdForProv === "all") return serviceCategories;
    const mc = mainCategories.find(
      (m) => (m._id || m.id) === selectedMainIdForProv
    );
    if (!mc || !Array.isArray(mc.serviceCategories)) return [];
    return mc.serviceCategories;
  }, [selectedMainIdForProv, mainCategories, serviceCategories]);

  // Auto-select first subcategory when Main Category filter changes
  useEffect(() => {
    if (availableSubCategories.length > 0) {
      const exists = availableSubCategories.some(
        (s) => (s._id || s.id) === selectedSubCatId
      );
      if (!exists) {
        setSelectedSubCatId(
          availableSubCategories[0]._id || availableSubCategories[0].id
        );
      }
    } else {
      setSelectedSubCatId("");
    }
  }, [availableSubCategories]);

  // Build orderedProviders list for selectedSubCatId
  useEffect(() => {
    if (!selectedSubCatId) {
      setOrderedProviders([]);
      return;
    }
    const matching = allProviders
      .filter((p) => {
        const catId =
          typeof p.serviceCategory === "object"
            ? p.serviceCategory?._id || p.serviceCategory?.id
            : p.serviceCategory;
        return catId === selectedSubCatId;
      })
      .sort((a, b) => {
        const sa = a.serialNumber > 0 ? Number(a.serialNumber) : Number.MAX_SAFE_INTEGER;
        const sb = b.serialNumber > 0 ? Number(b.serialNumber) : Number.MAX_SAFE_INTEGER;
        if (sa !== sb) return sa - sb;
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      });
    setOrderedProviders(matching);
  }, [selectedSubCatId, allProviders]);

  // Build orderedServices list for selectedMainIdForSvc
  useEffect(() => {
    if (!selectedMainIdForSvc) {
      setOrderedServices([]);
      return;
    }
    const mc = mainCategories.find(
      (m) => (m._id || m.id) === selectedMainIdForSvc
    );
    setOrderedServices(
      Array.isArray(mc?.serviceCategories) ? [...mc.serviceCategories] : []
    );
  }, [selectedMainIdForSvc, mainCategories]);

  // Generic move helper
  const moveItem = (list, setList, index, direction) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= list.length) return;
    const copy = [...list];
    const [moved] = copy.splice(index, 1);
    copy.splice(newIndex, 0, moved);
    setList(copy);
  };

  const [dragIndex, setDragIndex] = useState(null);

  // Generic move-to-position helper (1-based)
  const moveToPosition = (list, setList, fromIndex, targetPosStr) => {
    const targetPos = parseInt(targetPosStr, 10);
    if (isNaN(targetPos) || targetPos < 1) return;
    const clampedIndex = Math.min(Math.max(targetPos - 1, 0), list.length - 1);
    if (clampedIndex === fromIndex) return;
    const copy = [...list];
    const [moved] = copy.splice(fromIndex, 1);
    copy.splice(clampedIndex, 0, moved);
    setList(copy);
  };

  const handleSaveProvidersOrder = async () => {
    if (orderedProviders.length === 0) return;
    try {
      setSaving(true);
      const updates = orderedProviders.map((p, idx) => ({
        userId: p._id || p.id,
        serialNumber: idx + 1,
      }));
      await reorderProvidersApi(updates);
      // Update local allProviders serialNumbers
      const snMap = new Map(updates.map((u) => [u.userId, u.serialNumber]));
      setAllProviders((prev) =>
        prev.map((p) =>
          snMap.has(p._id || p.id)
            ? { ...p, serialNumber: snMap.get(p._id || p.id) }
            : p
        )
      );
      toast.success("Providers sequence saved successfully!");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save providers order");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveServicesOrder = async () => {
    if (!selectedMainIdForSvc || orderedServices.length === 0) return;
    try {
      setSaving(true);
      const serviceCategoryIds = orderedServices.map((s) => s._id || s.id);
      await reorderMainCategoryServicesApi(selectedMainIdForSvc, serviceCategoryIds);
      setMainCategories((prev) =>
        prev.map((m) =>
          (m._id || m.id) === selectedMainIdForSvc
            ? { ...m, serviceCategories: [...orderedServices] }
            : m
        )
      );
      toast.success("Services sequence saved successfully!");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save services order");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1
            className="text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2"
            style={{ color: themeColors.text }}
          >
            <FaSortNumericDown />
            Providers & Services Sequencing
          </h1>
          <p className="text-sm mt-1 opacity-75" style={{ color: themeColors.text }}>
            Admin Control: Sub-categories ke andar Providers aur Main Categories ke andar Services ka order set karein.
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold border self-start"
          style={{
            borderColor: themeColors.border,
            backgroundColor: themeColors.surface,
            color: themeColors.text,
          }}
        >
          <FaSyncAlt className="text-xs" /> Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("providers")}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all"
          style={{
            backgroundColor:
              activeTab === "providers" ? themeColors.primary : themeColors.surface,
            color:
              activeTab === "providers" ? themeColors.onPrimary : themeColors.text,
            borderColor:
              activeTab === "providers" ? themeColors.primary : themeColors.border,
          }}
        >
          <FaUserMd /> Providers Sequencing
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("services")}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all"
          style={{
            backgroundColor:
              activeTab === "services" ? themeColors.primary : themeColors.surface,
            color:
              activeTab === "services" ? themeColors.onPrimary : themeColors.text,
            borderColor:
              activeTab === "services" ? themeColors.primary : themeColors.border,
          }}
        >
          <FaLayerGroup /> Services Sequencing
        </button>
      </div>

      {/* TAB 1: PROVIDERS SEQUENCING */}
      {activeTab === "providers" && (
        <div
          className="rounded-2xl border shadow-sm p-5 space-y-4"
          style={{
            backgroundColor: themeColors.surface,
            borderColor: themeColors.border,
          }}
        >
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label
                className="block mb-1 text-xs font-semibold uppercase tracking-wide"
                style={{ color: themeColors.text }}
              >
                Filter by Main Category
              </label>
              <select
                value={selectedMainIdForProv}
                onChange={(e) => setSelectedMainIdForProv(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={{
                  borderColor: themeColors.border,
                  backgroundColor: themeColors.background,
                  color: themeColors.text,
                }}
              >
                <option value="all">-- All Main Categories --</option>
                {mainCategories.map((m) => (
                  <option key={m._id || m.id} value={m._id || m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                className="block mb-1 text-xs font-semibold uppercase tracking-wide"
                style={{ color: themeColors.text }}
              >
                Select Sub Category (Service)
              </label>
              <select
                value={selectedSubCatId}
                onChange={(e) => setSelectedSubCatId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={{
                  borderColor: themeColors.border,
                  backgroundColor: themeColors.background,
                  color: themeColors.text,
                }}
              >
                {availableSubCategories.length === 0 ? (
                  <option value="">No sub-categories available</option>
                ) : (
                  availableSubCategories.map((s) => (
                    <option key={s._id || s.id} value={s._id || s.id}>
                      {s.name}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t" style={{ borderColor: themeColors.border }}>
            <p className="text-xs opacity-75" style={{ color: themeColors.text }}>
              Total Providers in this category: <strong>{orderedProviders.length}</strong>. Up/Down buttons ya Position number daal kar order change karein, fir Save dabayein.
            </p>
            <button
              type="button"
              onClick={handleSaveProvidersOrder}
              disabled={saving || orderedProviders.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-50"
              style={{
                backgroundColor: themeColors.primary,
                color: themeColors.onPrimary,
              }}
            >
              <FaSave /> {saving ? "Saving..." : "Save Providers Sequence"}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ backgroundColor: themeColors.background + "50" }}>
                  {["Position", "Move to #", "Provider Name", "Reg ID", "Phone", "Pincode", "Reorder"].map((h) => (
                    <th
                      key={h}
                      className="px-3 py-2.5 text-left text-xs font-semibold uppercase"
                      style={{ color: themeColors.text }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: themeColors.border }}>
                {orderedProviders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-xs opacity-70" style={{ color: themeColors.text }}>
                      Is sub-category mein abhi koi service provider nahi hai.
                    </td>
                  </tr>
                ) : (
                  orderedProviders.map((p, idx) => (
                    <tr
                      key={p._id || p.id}
                      draggable
                      onDragStart={() => setDragIndex(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragIndex !== null && dragIndex !== idx) {
                          moveToPosition(orderedProviders, setOrderedProviders, dragIndex, idx + 1);
                        }
                        setDragIndex(null);
                      }}
                      className="cursor-grab active:cursor-grabbing hover:bg-black/[0.02]"
                    >
                      <td className="px-3 py-2.5 font-bold text-xs" style={{ color: themeColors.primary }}>
                        #{idx + 1}
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="number"
                          min={1}
                          max={orderedProviders.length}
                          defaultValue={idx + 1}
                          key={`${p._id || p.id}-${idx}`}
                          onBlur={(e) => moveToPosition(orderedProviders, setOrderedProviders, idx, e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              moveToPosition(orderedProviders, setOrderedProviders, idx, e.currentTarget.value);
                            }
                          }}
                          className="w-16 px-2 py-1 rounded border text-xs text-center"
                          style={{
                            borderColor: themeColors.border,
                            backgroundColor: themeColors.background,
                            color: themeColors.text,
                          }}
                          title="Type position number & press Enter"
                        />
                      </td>
                      <td className="px-3 py-2.5 font-medium" style={{ color: themeColors.text }}>
                        {p.fullName}
                      </td>
                      <td className="px-3 py-2.5 text-xs opacity-80" style={{ color: themeColors.text }}>
                        {p.registrationID || "-"}
                      </td>
                      <td className="px-3 py-2.5 text-xs" style={{ color: themeColors.text }}>
                        {p.mobileNumber || "-"}
                      </td>
                      <td className="px-3 py-2.5 text-xs" style={{ color: themeColors.text }}>
                        {p.pincode || "-"}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => moveItem(orderedProviders, setOrderedProviders, idx, -1)}
                            disabled={idx === 0}
                            className="p-1.5 rounded border disabled:opacity-30"
                            style={{ borderColor: themeColors.border, color: themeColors.text }}
                            title="Move Up"
                          >
                            <FaArrowUp className="text-xs" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveItem(orderedProviders, setOrderedProviders, idx, 1)}
                            disabled={idx === orderedProviders.length - 1}
                            className="p-1.5 rounded border disabled:opacity-30"
                            style={{ borderColor: themeColors.border, color: themeColors.text }}
                            title="Move Down"
                          >
                            <FaArrowDown className="text-xs" />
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
      )}

      {/* TAB 2: SERVICES SEQUENCING */}
      {activeTab === "services" && (
        <div
          className="rounded-2xl border shadow-sm p-5 space-y-4"
          style={{
            backgroundColor: themeColors.surface,
            borderColor: themeColors.border,
          }}
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="flex-1 max-w-md">
              <label
                className="block mb-1 text-xs font-semibold uppercase tracking-wide"
                style={{ color: themeColors.text }}
              >
                Select Main Category
              </label>
              <select
                value={selectedMainIdForSvc}
                onChange={(e) => setSelectedMainIdForSvc(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={{
                  borderColor: themeColors.border,
                  backgroundColor: themeColors.background,
                  color: themeColors.text,
                }}
              >
                {mainCategories.map((m) => (
                  <option key={m._id || m.id} value={m._id || m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleSaveServicesOrder}
              disabled={saving || orderedServices.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-50"
              style={{
                backgroundColor: themeColors.primary,
                color: themeColors.onPrimary,
              }}
            >
              <FaSave /> {saving ? "Saving..." : "Save Services Order"}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ backgroundColor: themeColors.background + "50" }}>
                  {["Position", "Move to #", "Service Name", "Description", "Reorder"].map((h) => (
                    <th
                      key={h}
                      className="px-3 py-2.5 text-left text-xs font-semibold uppercase"
                      style={{ color: themeColors.text }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: themeColors.border }}>
                {orderedServices.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-xs opacity-70" style={{ color: themeColors.text }}>
                      Is Main Category mein koi service assign nahi hai.
                    </td>
                  </tr>
                ) : (
                  orderedServices.map((s, idx) => (
                    <tr
                      key={s._id || s.id}
                      draggable
                      onDragStart={() => setDragIndex(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragIndex !== null && dragIndex !== idx) {
                          moveToPosition(orderedServices, setOrderedServices, dragIndex, idx + 1);
                        }
                        setDragIndex(null);
                      }}
                      className="cursor-grab active:cursor-grabbing hover:bg-black/[0.02]"
                    >
                      <td className="px-3 py-2.5 font-bold text-xs" style={{ color: themeColors.primary }}>
                        #{idx + 1}
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="number"
                          min={1}
                          max={orderedServices.length}
                          defaultValue={idx + 1}
                          key={`${s._id || s.id}-${idx}`}
                          onBlur={(e) => moveToPosition(orderedServices, setOrderedServices, idx, e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              moveToPosition(orderedServices, setOrderedServices, idx, e.currentTarget.value);
                            }
                          }}
                          className="w-16 px-2 py-1 rounded border text-xs text-center"
                          style={{
                            borderColor: themeColors.border,
                            backgroundColor: themeColors.background,
                            color: themeColors.text,
                          }}
                          title="Type position number & press Enter"
                        />
                      </td>
                      <td className="px-3 py-2.5 font-medium" style={{ color: themeColors.text }}>
                        {s.name}
                      </td>
                      <td className="px-3 py-2.5 text-xs opacity-80" style={{ color: themeColors.text }}>
                        {s.description || "-"}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => moveItem(orderedServices, setOrderedServices, idx, -1)}
                            disabled={idx === 0}
                            className="p-1.5 rounded border disabled:opacity-30"
                            style={{ borderColor: themeColors.border, color: themeColors.text }}
                            title="Move Up"
                          >
                            <FaArrowUp className="text-xs" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveItem(orderedServices, setOrderedServices, idx, 1)}
                            disabled={idx === orderedServices.length - 1}
                            className="p-1.5 rounded border disabled:opacity-30"
                            style={{ borderColor: themeColors.border, color: themeColors.text }}
                            title="Move Down"
                          >
                            <FaArrowDown className="text-xs" />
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
      )}
    </div>
  );
}
