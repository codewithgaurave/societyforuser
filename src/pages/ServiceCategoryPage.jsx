// src/pages/ServiceCategoryPage.jsx
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  FaListUl,
  FaPlus,
  FaEdit,
  FaTrash,
  FaSearch,
  FaSyncAlt,
  FaRegClock,
  FaImage,
  FaUpload,
} from "react-icons/fa";
import { useTheme } from "../context/ThemeContext";
import {
  listServiceCategories,
  createServiceCategory,
  updateServiceCategory,
  updateServiceCategoryIconApi,
  deleteServiceCategory,
} from "../apis/serviceCategory";

const fmtDateTime = (d) => {
  if (!d) return "-";
  try {
    const dt = new Date(d);
    return `${dt.toLocaleDateString()} ${dt.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    })}`;
  } catch {
    return "-";
  }
};

export default function ServiceCategoryPage() {
  const { themeColors } = useTheme();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [uploadingIconId, setUploadingIconId] = useState(null);

  // form state
  const [form, setForm] = useState({
    name: "",
    description: "",
    serialNumber: "",
    isFree: false,
  });

  const [mode, setMode] = useState("create"); // "create" | "edit"
  const [editingId, setEditingId] = useState(null);

  const resetForm = () => {
    setForm({ name: "", description: "", serialNumber: "", isFree: false });
    setMode("create");
    setEditingId(null);
  };

  const loadCategories = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await listServiceCategories();

      // response could be array OR { categories: [...] }
      const list = Array.isArray(res)
        ? res
        : res?.categories || res?.data || [];

      setCategories(list || []);
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to load service categories.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories || [];

    return (categories || []).filter((c) =>
      [c.name, c.description]
        .filter(Boolean)
        .map((v) => String(v).toLowerCase())
        .some((v) => v.includes(q))
    );
  }, [categories, search]);

  const ITEMS_PER_PAGE = 10;
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  const paginatedCategories = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredCategories.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredCategories, currentPage]);

  const totalPages = Math.ceil(filteredCategories.length / ITEMS_PER_PAGE);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name.trim()) {
      toast.error("Category name is required");
      return;
    }

    try {
      setSaving(true);

      if (mode === "create") {
        const res = await createServiceCategory({
          name: form.name.trim(),
          description: form.description.trim(),
          serialNumber: Number(form.serialNumber) || 0,
          isFree: form.isFree,
        });

        const newCategory = res?.category || res?.data || res;
        if (newCategory) {
          setCategories((prev) => [newCategory, ...(prev || [])]);
        }

        toast.success(res?.message || "Category created successfully");
        resetForm();
      } else if (mode === "edit" && editingId) {
        const res = await updateServiceCategory(editingId, {
          name: form.name.trim(),
          description: form.description.trim(),
          serialNumber: Number(form.serialNumber) || 0,
          isFree: form.isFree,
        });

        const updated = res?.category || res?.data || res;
        if (updated) {
          setCategories((prev) =>
            (prev || []).map((c) => ((c._id || c.id) === editingId ? updated : c))
          );
        }

        toast.success(res?.message || "Category updated successfully");
        resetForm();
      }
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to save category.";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleEditClick = (category) => {
    setMode("edit");
    setEditingId(category._id || category.id);
    setForm({
      name: category.name || "",
      description: category.description || "",
      serialNumber: category.serialNumber > 0 ? String(category.serialNumber) : "",
      isFree: category.isFree || false,
    });
  };

  const handleIconUpload = async (category, file) => {
    if (!file) return;
    try {
      const categoryId = category._id || category.id;
      setUploadingIconId(categoryId);
      const formData = new FormData();
      formData.append("icon", file);
      const res = await updateServiceCategoryIconApi(categoryId, formData);
      const updated = res?.category || res?.data || res;
      if (updated) {
        setCategories((prev) =>
          (prev || []).map((c) =>
            (c._id || c.id) === categoryId ? { ...c, icon: updated.icon } : c
          )
        );
      }
      toast.success("Icon updated successfully");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to upload icon");
    } finally {
      setUploadingIconId(null);
    }
  };

  const handleDeleteClick = async (category) => {
    const ok = window.confirm(
      `Are you sure you want to delete category "${category.name}"?`
    );
    if (!ok) return;

    try {
      const categoryId = category._id || category.id;
      const res = await deleteServiceCategory(categoryId);
      toast.success(res?.message || "Category deleted successfully");
      setCategories((prev) => (prev || []).filter((c) => (c._id || c.id) !== categoryId));

      // if we were editing this, reset form
      if (editingId === categoryId) {
        resetForm();
      }
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to delete category.";
      toast.error(msg);
    }
  };

  // ======= UI STATES =======
  if (loading) {
    return (
      <div className="min-h-[40vh] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto" />
          <p className="mt-4" style={{ color: themeColors.text }}>
            Loading service categories...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="p-4 rounded-lg border"
        style={{
          borderColor: themeColors.border,
          color: themeColors.danger,
          backgroundColor: themeColors.surface,
        }}
      >
        {error}
      </div>
    );
  }

  // ======= MAIN RENDER =======
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1
            className="text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2"
            style={{ color: themeColors.text }}
          >
            <FaListUl />
            Service Categories
          </h1>
          <p
            className="text-sm mt-1 opacity-75"
            style={{ color: themeColors.text }}
          >
            Yaha se aap service categories create, edit aur delete kar sakte ho.
          </p>
        </div>

        <button
          type="button"
          onClick={loadCategories}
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

      {/* Main layout: Form + List */}
      <div className="grid lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] gap-6">
        {/* Form Card */}
        <div
          className="rounded-2xl border shadow-sm p-4 md:p-5"
          style={{
            backgroundColor: themeColors.surface,
            borderColor: themeColors.border,
          }}
        >
          <div className="flex items-center justify-between mb-4">
            <h2
              className="text-base font-semibold flex items-center gap-2"
              style={{ color: themeColors.text }}
            >
              {mode === "create" ? (
                <>
                  <FaPlus /> Create Category
                </>
              ) : (
                <>
                  <FaEdit /> Edit Category
                </>
              )}
            </h2>

            {mode === "edit" && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold px-2 py-1 rounded-md border"
                style={{
                  borderColor: themeColors.border,
                  color: themeColors.text,
                  backgroundColor: themeColors.background,
                }}
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="name"
                className="block mb-1 text-xs font-semibold uppercase tracking-wide"
                style={{ color: themeColors.text }}
              >
                Category Name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                value={form.name}
                onChange={handleChange}
                placeholder="e.g. Electrician"
                className="w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 transition-all"
                style={{
                  borderColor: themeColors.border,
                  backgroundColor: themeColors.background,
                  color: themeColors.text,
                }}
                disabled={saving}
                required
              />
            </div>

            <div>
              <label
                htmlFor="serialNumber"
                className="block mb-1 text-xs font-semibold uppercase tracking-wide"
                style={{ color: themeColors.text }}
              >
                Serial Number (Display Order)
              </label>
              <input
                id="serialNumber"
                name="serialNumber"
                type="number"
                min="0"
                value={form.serialNumber}
                onChange={handleChange}
                placeholder="e.g. 1, 2, 3 (0 = auto)"
                className="w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 transition-all"
                style={{
                  borderColor: themeColors.border,
                  backgroundColor: themeColors.background,
                  color: themeColors.text,
                }}
                disabled={saving}
              />
            </div>

            <div>
              <label
                htmlFor="description"
                className="block mb-1 text-xs font-semibold uppercase tracking-wide"
                style={{ color: themeColors.text }}
              >
                Description
              </label>
              <textarea
                id="description"
                name="description"
                rows={3}
                value={form.description}
                onChange={handleChange}
                placeholder="All electrician related services..."
                className="w-full px-3 py-2 rounded-lg border text-sm resize-none focus:outline-none focus:ring-2 transition-all"
                style={{
                  borderColor: themeColors.border,
                  backgroundColor: themeColors.background,
                  color: themeColors.text,
                }}
                disabled={saving}
              />
            </div>

            <div className="flex items-center gap-2 pt-1 pb-2">
              <input
                type="checkbox"
                id="isFree"
                name="isFree"
                checked={form.isFree}
                onChange={(e) => setForm((prev) => ({ ...prev, isFree: e.target.checked }))}
                className="rounded text-blue-500 cursor-pointer h-4 w-4"
              />
              <label htmlFor="isFree" className="text-xs font-semibold select-none cursor-pointer" style={{ color: themeColors.text }}>
                Free Plan (Contacts visible without paid subscription)
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all disabled:opacity-60 disabled:cursor-not-allowed hover:shadow-md"
              style={{
                backgroundColor: themeColors.primary,
                color: themeColors.onPrimary,
              }}
            >
              {saving ? (
                <>
                  <FaRegClock className="animate-spin" />
                  Saving...
                </>
              ) : mode === "create" ? (
                <>
                  <FaPlus />
                  Create Category
                </>
              ) : (
                <>
                  <FaEdit />
                  Update Category
                </>
              )}
            </button>
          </form>
        </div>

        {/* List Card */}
        <div
          className="rounded-2xl border shadow-sm p-4 md:p-5 flex flex-col"
          style={{
            backgroundColor: themeColors.surface,
            borderColor: themeColors.border,
          }}
        >
          {/* Search */}
          <div className="flex flex-col md:flex-row gap-3 md:items-center mb-4">
            <div className="flex-1 relative">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 opacity-60 text-xs" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search category by name or description"
                className="w-full pl-8 pr-3 py-2 rounded-lg border text-sm"
                style={{
                  borderColor: themeColors.border,
                  backgroundColor: themeColors.background,
                  color: themeColors.text,
                }}
              />
            </div>
            <div className="text-xs opacity-70" style={{ color: themeColors.text }}>
              Total:{" "}
              <span className="font-semibold">{categories?.length || 0}</span>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto max-h-[60vh]">
            <table className="w-full text-sm">
              <thead>
                <tr
                  style={{
                    backgroundColor: themeColors.background + "30",
                  }}
                >
                  {["S.No.", "Icon", "Name", "Description", "Free Plan", "Created", "Updated"].map(
                    (head) => (
                      <th
                        key={head}
                        className="px-4 py-2 text-left text-xs font-semibold uppercase tracking-wide"
                        style={{ color: themeColors.text }}
                      >
                        {head}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody
                className="divide-y"
                style={{ borderColor: themeColors.border }}
              >
                {paginatedCategories.map((c, idx) => (
                  <tr key={c._id || c.id}>
                    <td
                      className="px-4 py-2 text-xs font-semibold"
                      style={{ color: themeColors.text }}
                    >
                      {c.serialNumber > 0 ? (
                        <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold">
                          #{c.serialNumber}
                        </span>
                      ) : (
                        <span className="opacity-60">{(currentPage - 1) * ITEMS_PER_PAGE + idx + 1}</span>
                      )}
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex flex-col items-center gap-1">
                        {c.icon ? (
                          <img src={c.icon} alt={c.name} className="w-10 h-10 rounded-lg object-cover border" style={{ borderColor: themeColors.border }} />
                        ) : (
                          <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: themeColors.background, border: `1px dashed ${themeColors.border}` }}>
                            <FaImage className="text-gray-400 text-sm" />
                          </div>
                        )}
                        <label className="cursor-pointer">
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleIconUpload(c, e.target.files[0])}
                            disabled={uploadingIconId === (c._id || c.id)}
                          />
                          <span
                            className="text-[10px] px-1.5 py-0.5 rounded border inline-flex items-center gap-1"
                            style={{ borderColor: themeColors.border, color: themeColors.text, backgroundColor: themeColors.background }}
                          >
                            {uploadingIconId === (c._id || c.id) ? (
                              <FaRegClock className="animate-spin text-[9px]" />
                            ) : (
                              <FaUpload className="text-[9px]" />
                            )}
                            {c.icon ? "Change" : "Upload"}
                          </span>
                        </label>
                      </div>
                    </td>
                    <td
                      className="px-4 py-2 font-medium"
                      style={{ color: themeColors.text }}
                    >
                      {c.name || "-"}
                    </td>
                    <td
                      className="px-4 py-2 text-xs"
                      style={{ color: themeColors.text }}
                    >
                      {c.description || "-"}
                    </td>
                    <td className="px-4 py-2 text-xs">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const newStatus = !c.isFree;
                            const res = await updateServiceCategory(c._id || c.id, {
                              name: c.name,
                              description: c.description,
                              isFree: newStatus,
                            });
                            const updated = res?.category || res?.data || res;
                            if (updated) {
                              setCategories((prev) =>
                                prev.map((item) => ((item._id || item.id) === (c._id || c.id) ? updated : item))
                              );
                            }
                            toast.success(`Category "${c.name}" is now ${newStatus ? "Free" : "Paid"}`);
                          } catch (err) {
                            toast.error("Failed to toggle category type");
                          }
                        }}
                        className="px-2 py-0.5 rounded-full text-[10px] font-semibold transition-colors duration-150 border cursor-pointer"
                        style={{
                          backgroundColor: c.isFree ? themeColors.success + "15" : themeColors.border,
                          color: c.isFree ? themeColors.success : themeColors.text,
                          borderColor: c.isFree ? themeColors.success + "40" : themeColors.border,
                        }}
                      >
                        {c.isFree ? "Free" : "Paid"}
                      </button>
                    </td>
                    <td
                      className="px-4 py-2 text-xs"
                      style={{ color: themeColors.text }}
                    >
                      {fmtDateTime(c.createdAt)}
                    </td>
                    <td
                      className="px-4 py-2 text-xs"
                      style={{ color: themeColors.text }}
                    >
                      {fmtDateTime(c.updatedAt)}
                    </td>
                  </tr>
                ))}

                {filteredCategories.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-sm"
                      style={{ color: themeColors.text }}
                    >
                      No categories found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="p-4 border-t flex items-center justify-between mt-auto" style={{ borderColor: themeColors.border }}>
              <span className="text-sm opacity-70" style={{ color: themeColors.text }}>
                Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, filteredCategories.length)} of {filteredCategories.length}
              </span>
              <div className="flex gap-2">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  className="px-3 py-1 rounded border text-sm disabled:opacity-50"
                  style={{ borderColor: themeColors.border, color: themeColors.text }}
                >
                  Prev
                </button>
                <span className="px-3 py-1 text-sm" style={{ color: themeColors.text }}>
                  {currentPage} / {totalPages}
                </span>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  className="px-3 py-1 rounded border text-sm disabled:opacity-50"
                  style={{ borderColor: themeColors.border, color: themeColors.text }}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
