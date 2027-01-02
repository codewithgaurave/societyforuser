import { useEffect, useState } from "react";
import { toast } from "sonner";
import { FaPlus, FaEdit, FaTrash, FaSyncAlt, FaTimes, FaCheckCircle } from "react-icons/fa";
import { useTheme } from "../context/ThemeContext";
import { listPlans, createPlan, updatePlan, deletePlan } from "../apis/plans";

const fmtLimit = (val) => {
  if (val === -1) return "Unlimited";
  return val ?? 0;
};

const DEFAULT_FORM = {
  name: "",
  displayName: "",
  userType: "society service",
  price: 0,
  durationDays: 30,
  featuresList: [],
  customLimits: [],
  // Numeric Limits (-1 = Unlimited)
  maxPostsPerMonth: 5,
  templatesAllowed: 0,
  maxAvailabilityLocations: 1,
  maxServices: 1,
  maxPhotos: 5,
  maxVideos: 0,
  maxEnquiriesPerMonth: 5,
  maxOffersPerMonth: 2,
  maxAppliesPerMonth: 0,
  maxNeedsPerMonth: 3,
  maxApplicationsPerNeed: 5,
  // Boolean Feature Toggles
  tatkalEnabled: false,
  availabilityEnabled: true,
  priorityListing: false,
  verifiedBadge: false,
  canViewDirectContact: false,
  directWorkerContact: false,
  featuredNeed: false,
  analyticsAccess: false,
  whatsappAlerts: false,
  sosAlertsAccess: true,
  customBranding: false,
  isActive: true,
};

const PlanManagementPage = () => {
  const { isDarkMode, themeColors } = useTheme();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [formData, setFormData] = useState(DEFAULT_FORM);

  // Inputs for adding new feature / custom limit
  const [newFeatureText, setNewFeatureText] = useState("");
  const [newCustomName, setNewCustomName] = useState("");
  const [newCustomLimit, setNewCustomLimit] = useState("5");
  const [newCustomUnit, setNewCustomUnit] = useState("per month");

  const fetchPlans = async () => {
    try {
      setLoading(true);
      const data = await listPlans();
      setPlans(data || []);
    } catch {
      toast.error("Failed to load plans");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlans();
  }, []);

  const handleOpenModal = (plan = null) => {
    setNewFeatureText("");
    setNewCustomName("");
    setNewCustomLimit("5");
    setNewCustomUnit("per month");
    if (plan) {
      setEditingPlan(plan);
      const l = plan.limits || {};
      setFormData({
        name: plan.name || "",
        displayName: plan.displayName || "",
        userType: plan.userType || "society service",
        price: plan.price ?? 0,
        durationDays: plan.durationDays ?? 30,
        featuresList: Array.isArray(plan.features) ? [...plan.features] : [],
        customLimits: Array.isArray(plan.customLimits) ? plan.customLimits.map((c) => ({ ...c })) : [],
        maxPostsPerMonth: l.maxPostsPerMonth ?? 5,
        templatesAllowed: l.templatesAllowed ?? 0,
        maxAvailabilityLocations: l.maxAvailabilityLocations ?? 1,
        maxServices: l.maxServices ?? 1,
        maxPhotos: l.maxPhotos ?? 5,
        maxVideos: l.maxVideos ?? 0,
        maxEnquiriesPerMonth: l.maxEnquiriesPerMonth ?? 5,
        maxOffersPerMonth: l.maxOffersPerMonth ?? 2,
        maxAppliesPerMonth: l.maxAppliesPerMonth ?? 0,
        maxNeedsPerMonth: l.maxNeedsPerMonth ?? 3,
        maxApplicationsPerNeed: l.maxApplicationsPerNeed ?? 5,
        tatkalEnabled: Boolean(l.tatkalEnabled),
        availabilityEnabled: l.availabilityEnabled !== false,
        priorityListing: Boolean(l.priorityListing),
        verifiedBadge: Boolean(l.verifiedBadge),
        canViewDirectContact: Boolean(l.canViewDirectContact),
        directWorkerContact: Boolean(l.directWorkerContact),
        featuredNeed: Boolean(l.featuredNeed),
        analyticsAccess: Boolean(l.analyticsAccess),
        whatsappAlerts: Boolean(l.whatsappAlerts),
        sosAlertsAccess: l.sosAlertsAccess !== false,
        customBranding: Boolean(l.customBranding),
        isActive: plan.isActive ?? true,
      });
    } else {
      setEditingPlan(null);
      setFormData(DEFAULT_FORM);
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingPlan(null);
  };

  const handleAddFeature = () => {
    const clean = newFeatureText.trim();
    if (!clean) return;
    if (formData.featuresList.includes(clean)) {
      toast.error("Feature already added");
      return;
    }
    setFormData((f) => ({ ...f, featuresList: [...f.featuresList, clean] }));
    setNewFeatureText("");
  };

  const handleRemoveFeature = (idx) => {
    setFormData((f) => ({
      ...f,
      featuresList: f.featuresList.filter((_, i) => i !== idx),
    }));
  };

  const handleAddCustomLimit = () => {
    const name = newCustomName.trim();
    if (!name) {
      toast.error("Enter feature name");
      return;
    }
    const limitNum = Number(newCustomLimit);
    if (Number.isNaN(limitNum)) {
      toast.error("Enter a valid number (-1 for Unlimited)");
      return;
    }
    setFormData((f) => ({
      ...f,
      customLimits: [
        ...f.customLimits,
        { name, limit: limitNum, unit: newCustomUnit.trim(), enabled: true },
      ],
    }));
    setNewCustomName("");
    setNewCustomLimit("5");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: formData.name.trim(),
        displayName: formData.displayName.trim(),
        userType: formData.userType,
        price: Number(formData.price),
        durationDays: Number(formData.durationDays),
        features: formData.featuresList,
        customLimits: formData.customLimits,
        limits: {
          maxPostsPerMonth: Number(formData.maxPostsPerMonth),
          templatesAllowed: Number(formData.templatesAllowed),
          maxAvailabilityLocations: Number(formData.maxAvailabilityLocations),
          maxServices: Number(formData.maxServices),
          maxPhotos: Number(formData.maxPhotos),
          maxVideos: Number(formData.maxVideos),
          maxEnquiriesPerMonth: Number(formData.maxEnquiriesPerMonth),
          maxOffersPerMonth: Number(formData.maxOffersPerMonth),
          maxAppliesPerMonth: Number(formData.maxAppliesPerMonth),
          maxNeedsPerMonth: Number(formData.maxNeedsPerMonth),
          maxApplicationsPerNeed: Number(formData.maxApplicationsPerNeed),
          tatkalEnabled: formData.tatkalEnabled,
          availabilityEnabled: formData.availabilityEnabled,
          priorityListing: formData.priorityListing,
          verifiedBadge: formData.verifiedBadge,
          canViewDirectContact: formData.canViewDirectContact,
          directWorkerContact: formData.directWorkerContact,
          featuredNeed: formData.featuredNeed,
          analyticsAccess: formData.analyticsAccess,
          whatsappAlerts: formData.whatsappAlerts,
          sosAlertsAccess: formData.sosAlertsAccess,
          customBranding: formData.customBranding,
        },
        isActive: formData.isActive,
      };

      if (editingPlan) {
        await updatePlan(editingPlan._id, payload);
        toast.success("Plan updated successfully");
      } else {
        await createPlan(payload);
        toast.success("Plan created successfully");
      }
      handleCloseModal();
      fetchPlans();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to save plan");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this plan?")) return;
    try {
      await deletePlan(id);
      toast.success("Plan deleted");
      fetchPlans();
    } catch {
      toast.error("Failed to delete plan");
    }
  };

  const numericFields = [
    { key: "maxPostsPerMonth", label: "Posts / Month" },
    { key: "templatesAllowed", label: "Templates Allowed" },
    { key: "maxAvailabilityLocations", label: "Availability PIN Codes / Locations" },
    { key: "maxServices", label: "Services Allowed" },
    { key: "maxPhotos", label: "Photos Limit" },
    { key: "maxVideos", label: "Videos Limit" },
    { key: "maxEnquiriesPerMonth", label: "Customer Enquiries / Month" },
    { key: "maxOffersPerMonth", label: "Offers / Month" },
    { key: "maxAppliesPerMonth", label: "Job Applies / Month" },
    { key: "maxNeedsPerMonth", label: "Needs / Month (Member)" },
    { key: "maxApplicationsPerNeed", label: "Applications / Need" },
  ];

  const booleanToggles = [
    { key: "availabilityEnabled", label: "Add Availability Allowed" },
    { key: "tatkalEnabled", label: "Tatkal Seva Enabled" },
    { key: "priorityListing", label: "Priority Listing" },
    { key: "verifiedBadge", label: "Verified Badge" },
    { key: "canViewDirectContact", label: "Direct Contact Access" },
    { key: "directWorkerContact", label: "Direct Provider Contact" },
    { key: "featuredNeed", label: "Featured Need" },
    { key: "analyticsAccess", label: "Analytics & Insights" },
    { key: "whatsappAlerts", label: "WhatsApp Lead Alerts" },
    { key: "sosAlertsAccess", label: "SOS Alerts Access" },
    { key: "customBranding", label: "Custom Branding" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: themeColors?.text }}>
            Subscription Plans & Limits
          </h1>
          <p className="text-sm opacity-75" style={{ color: themeColors?.text }}>
            Har plan ke Features, Limits (Posts, Templates, PIN Codes, Services, Photos, Videos, Enquiries) aur Custom Features manage karein.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchPlans}
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg border transition hover:opacity-80"
            style={{
              borderColor: themeColors?.border,
              backgroundColor: themeColors?.surface,
              color: themeColors?.text,
            }}
          >
            <FaSyncAlt className={loading ? "animate-spin" : ""} /> Refresh
          </button>
          <button
            onClick={() => handleOpenModal()}
            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition shadow-sm"
          >
            <FaPlus /> Add New Plan
          </button>
        </div>
      </div>

      {/* Plans Grid */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      ) : plans.length === 0 ? (
        <div className="p-12 text-center rounded-xl border border-dashed text-gray-500">
          No subscription plans found. Click &quot;Add New Plan&quot; to create one.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {plans.map((p) => {
            const l = p.limits || {};
            return (
              <div
                key={p._id}
                className={`rounded-2xl border p-6 flex flex-col justify-between transition shadow-sm hover:shadow-md ${
                  isDarkMode ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"
                }`}
              >
                <div>
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <span
                        className={`inline-block px-2.5 py-0.5 text-[11px] font-semibold uppercase rounded-full mb-1.5 ${
                          p.userType === "society service"
                            ? "bg-purple-100 text-purple-800"
                            : "bg-blue-100 text-blue-800"
                        }`}
                      >
                        {p.userType}
                      </span>
                      <h3 className="text-xl font-bold">{p.displayName}</h3>
                      <p className="text-xs text-gray-500 font-mono">Key: {p.name}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-extrabold text-indigo-600">₹{p.price}</div>
                      <div className="text-xs text-gray-500">{p.durationDays} days</div>
                    </div>
                  </div>

                  {/* Limits Summary */}
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] my-3 p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900/50 border dark:border-gray-700">
                    <div>Posts/Mo: <strong>{fmtLimit(l.maxPostsPerMonth)}</strong></div>
                    <div>Templates: <strong>{fmtLimit(l.templatesAllowed)}</strong></div>
                    <div>PIN Codes: <strong>{fmtLimit(l.maxAvailabilityLocations ?? 1)}</strong></div>
                    <div>Services: <strong>{fmtLimit(l.maxServices ?? 1)}</strong></div>
                    <div>Photos: <strong>{fmtLimit(l.maxPhotos ?? 5)}</strong></div>
                    <div>Videos: <strong>{fmtLimit(l.maxVideos ?? 0)}</strong></div>
                    <div>Enquiries: <strong>{fmtLimit(l.maxEnquiriesPerMonth ?? 5)}</strong></div>
                    <div>Offers: <strong>{fmtLimit(l.maxOffersPerMonth ?? 2)}</strong></div>
                    <div>Add Availability: <strong>{l.availabilityEnabled === false ? "No" : "Yes"}</strong></div>
                    <div>Tatkal Seva: <strong>{l.tatkalEnabled ? "Yes" : "No"}</strong></div>
                  </div>

                  {/* Custom Limits */}
                  {Array.isArray(p.customLimits) && p.customLimits.length > 0 && (
                    <div className="mb-3 space-y-1">
                      <div className="text-[11px] font-semibold uppercase opacity-70">Custom Limits</div>
                      <div className="flex flex-wrap gap-1.5">
                        {p.customLimits.map((cl, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 text-[11px] rounded-full bg-indigo-50 text-indigo-700 font-medium"
                          >
                            {cl.name}: {fmtLimit(cl.limit)} {cl.unit || ""}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Features List */}
                  <div className="space-y-1.5 mt-3">
                    {(p.features || []).map((f, i) => (
                      <div key={i} className="text-xs flex items-center gap-1.5">
                        <FaCheckCircle className="text-emerald-500 shrink-0" />
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 mt-5 border-t dark:border-gray-700">
                  <span
                    className={`px-2 py-0.5 text-xs rounded-full font-semibold ${
                      p.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                    }`}
                  >
                    {p.isActive ? "Active" : "Inactive"}
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleOpenModal(p)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                    >
                      <FaEdit /> Edit
                    </button>
                    <button
                      onClick={() => handleDelete(p._id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                    >
                      <FaTrash />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Plan Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div
            className={`w-full max-w-3xl rounded-2xl border shadow-xl max-h-[92vh] overflow-y-auto ${
              isDarkMode ? "bg-gray-900 border-gray-700 text-white" : "bg-white border-gray-200 text-gray-900"
            }`}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b dark:border-gray-700">
              <h2 className="text-lg font-bold">
                {editingPlan ? `Customize Plan: ${editingPlan.displayName}` : "Create New Plan"}
              </h2>
              <button onClick={handleCloseModal} className="p-1.5 rounded-lg hover:opacity-70">
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5 text-xs">
              {/* Basic Details */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold block mb-1">Plan Key (e.g. basic, pro)</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border dark:bg-gray-800 dark:border-gray-700"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Display Name</label>
                  <input
                    type="text"
                    value={formData.displayName}
                    onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border dark:bg-gray-800 dark:border-gray-700"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">User Type</label>
                  <select
                    value={formData.userType}
                    onChange={(e) => setFormData({ ...formData, userType: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border dark:bg-gray-800 dark:border-gray-700"
                  >
                    <option value="society service">Society Service (Provider)</option>
                    <option value="society member">Society Member</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold block mb-1">Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border dark:bg-gray-800 dark:border-gray-700"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Duration (Days)</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.durationDays}
                    onChange={(e) => setFormData({ ...formData, durationDays: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border dark:bg-gray-800 dark:border-gray-700"
                    required
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    />
                    <span className="font-semibold">Plan Active</span>
                  </label>
                </div>
              </div>

              {/* Numeric Feature Limits */}
              <div className="pt-3 border-t dark:border-gray-700">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-bold text-sm">Feature Limits</h3>
                  <span className="text-[11px] opacity-70">Tip: Enter -1 for Unlimited</span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {numericFields.map((nf) => (
                    <div key={nf.key}>
                      <label className="font-semibold block mb-1 text-[11px]">{nf.label}</label>
                      <input
                        type="number"
                        min="-1"
                        value={formData[nf.key]}
                        onChange={(e) =>
                          setFormData({ ...formData, [nf.key]: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border dark:bg-gray-800 dark:border-gray-700"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Boolean Feature Toggles */}
              <div className="pt-3 border-t dark:border-gray-700">
                <h3 className="font-bold text-sm mb-2">Feature Access Toggles</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {booleanToggles.map((bt) => (
                    <label key={bt.key} className="flex items-center gap-2 cursor-pointer p-1.5 rounded border dark:border-gray-700">
                      <input
                        type="checkbox"
                        checked={Boolean(formData[bt.key])}
                        onChange={(e) =>
                          setFormData({ ...formData, [bt.key]: e.target.checked })
                        }
                      />
                      <span>{bt.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Custom Features + Limits Builder */}
              <div className="pt-3 border-t dark:border-gray-700 space-y-2">
                <h3 className="font-bold text-sm">Custom Features & Limits</h3>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={newCustomName}
                    onChange={(e) => setNewCustomName(e.target.value)}
                    placeholder="Feature name (e.g. Featured Banner)"
                    className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg border dark:bg-gray-800 dark:border-gray-700"
                  />
                  <input
                    type="number"
                    min="-1"
                    value={newCustomLimit}
                    onChange={(e) => setNewCustomLimit(e.target.value)}
                    placeholder="Limit (-1 = Unlimited)"
                    className="w-28 px-2.5 py-1.5 rounded-lg border dark:bg-gray-800 dark:border-gray-700"
                  />
                  <input
                    type="text"
                    value={newCustomUnit}
                    onChange={(e) => setNewCustomUnit(e.target.value)}
                    placeholder="Unit (e.g. /month)"
                    className="w-28 px-2.5 py-1.5 rounded-lg border dark:bg-gray-800 dark:border-gray-700"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomLimit}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold"
                  >
                    + Add Limit
                  </button>
                </div>

                {formData.customLimits.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {formData.customLimits.map((cl, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-semibold"
                      >
                        {cl.name}: {fmtLimit(cl.limit)} {cl.unit}
                        <button
                          type="button"
                          onClick={() =>
                            setFormData((f) => ({
                              ...f,
                              customLimits: f.customLimits.filter((_, i) => i !== idx),
                            }))
                          }
                          className="text-red-500 hover:text-red-700"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Display Features List */}
              <div className="pt-3 border-t dark:border-gray-700 space-y-2">
                <h3 className="font-bold text-sm">Plan Display Features (Points shown to users)</h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newFeatureText}
                    onChange={(e) => setNewFeatureText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddFeature();
                      }
                    }}
                    placeholder="Add a feature bullet point (e.g. Up to 10 PIN Codes Availability)"
                    className="flex-1 px-3 py-1.5 rounded-lg border dark:bg-gray-800 dark:border-gray-700"
                  />
                  <button
                    type="button"
                    onClick={handleAddFeature}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                  >
                    + Add Feature
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {formData.featuresList.map((feat, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 border dark:border-gray-700"
                    >
                      {feat}
                      <button
                        type="button"
                        onClick={() => handleRemoveFeature(idx)}
                        className="text-red-500 font-bold"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t dark:border-gray-700">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 rounded-lg border dark:border-gray-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700"
                >
                  {editingPlan ? "Save Changes" : "Create Plan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlanManagementPage;
