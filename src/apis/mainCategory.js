// src/apis/mainCategory.js
import http from "./http";

// ADMIN: List all main categories (active + inactive)
// GET /api/main-categories/admin/all/list
export const listMainCategories = async () => {
  try {
    const { data } = await http.get("/api/main-categories/admin/all/list");
    if (Array.isArray(data)) return data;
    const list = data?.mainCategories || data?.data || [];
    if (list.length > 0) return list;
  } catch (_) {}
  const { data } = await http.get("/api/main-categories");
  if (Array.isArray(data)) return data;
  return data?.mainCategories || data?.data || [];
};

// ADMIN: Create main category
// POST /api/main-categories
// Body: { name, description, serviceCategoryIds: [] }
export const createMainCategory = async ({
  name,
  description,
  serviceCategoryIds = [],
  serialNumber = 0,
}) => {
  const { data } = await http.post("/api/main-categories", {
    name,
    description,
    serviceCategoryIds,
    serialNumber: Number(serialNumber) || 0,
  });

  // Expected: { message, mainCategory }
  return data;
};

// ADMIN: Update main category by ID
// PUT /api/main-categories/:mainCategoryId
export const updateMainCategory = async (mainCategoryId, payload) => {
  const { data } = await http.put(
    `/api/main-categories/${mainCategoryId}`,
    payload
  );
  // Expected: { message, mainCategory }
  return data;
};

// ADMIN: Upload/Update main category icon
// PATCH /api/main-categories/:id/icon
export const updateMainCategoryIconApi = async (mainCategoryId, formData) => {
  const { data } = await http.patch(`/api/main-categories/${mainCategoryId}/icon`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
};

// ADMIN: Delete (soft delete) main category by ID
// DELETE /api/main-categories/:mainCategoryId
export const deleteMainCategory = async (mainCategoryId) => {
  const { data } = await http.delete(`/api/main-categories/${mainCategoryId}`);
  // Expected: { message, mainCategory }
  return data;
};

// ADMIN: Reorder service categories inside a main category
export const reorderMainCategoryServicesApi = async (mainCategoryId, serviceCategoryIds) => {
  const { data } = await http.put(`/api/main-categories/${mainCategoryId}/reorder-services`, {
    serviceCategoryIds,
  });
  return data;
};
