// src/apis/users.js
import http from "./http";

// PUBLIC / ADMIN: Register user
// POST /api/users/register
export const registerUser = async (payload) => {
  const { data } = await http.post("/api/users/register", payload);
  return data;
};

export const listTatkalUsers = async () => {
  const { data } = await http.get("/api/users/tatkal");
  // Agar API exactly wohi de rahi hai jo tumne bheja hai:
  // { users: [...] }
  if (Array.isArray(data)) return data;
  return data?.users || [];
};

// ADMIN ONLY: List all users
// GET /api/users
export const listUsers = async () => {
  const { data } = await http.get("/api/users");
  if (Array.isArray(data)) return data;
  return data?.users || [];
};

// ✅ NEW: Get user full details (profile + availability + holidays + templates)
// GET /api/users/:userId/details
export const getUserDetails = async (userId) => {
  const { data } = await http.get(`/api/users/${userId}/details`);
  return data; // { user, availability, holidays, templates, hasActiveHoliday, hasTemplates }
};

// ADMIN ONLY: Block / Unblock user
// PATCH /api/users/:userId/block
export const updateUserBlockStatus = async (userId, isBlocked) => {
  const { data } = await http.patch(`/api/users/${userId}/block`, { isBlocked });
  return data;
};

// ADMIN ONLY: Grant / Revoke RWA user access
// PATCH /api/users/:userId/rwa-status
export const updateUserRwaStatus = async (userId, isRwaUser) => {
  const { data } = await http.patch(`/api/users/${userId}/rwa-status`, { isRwaUser });
  return data;
};

// ADMIN ONLY: Update user (without password)
// PUT /api/users/:userId
export const adminUpdateUser = async (userId, payload) => {
  const { data } = await http.put(`/api/users/${userId}`, payload);
  return data;
};

// ADMIN ONLY: Delete user
// DELETE /api/users/:userId
export const deleteUser = async (userId) => {
  const { data } = await http.delete(`/api/users/${userId}`);
  return data;
};

// ADMIN ONLY: Bulk update provider serial numbers
export const reorderProvidersApi = async (updates) => {
  const { data } = await http.post("/api/users/admin/reorder-providers", { updates });
  return data;
};

// ADMIN ONLY: SOS Records & Auto-Delete Settings
export const listAdminSosApi = async () => {
  const { data } = await http.get("/api/users/admin/sos");
  return data;
};

export const deleteAdminSosApi = async (id) => {
  const { data } = await http.delete(`/api/users/admin/sos/${id}`);
  return data;
};

export const cleanupExpiredSosApi = async () => {
  const { data } = await http.delete("/api/users/admin/sos/cleanup/expired");
  return data;
};

export const updateSosSettingsApi = async (sosAutoDeleteHours) => {
  const { data } = await http.put("/api/users/admin/sos/settings", { sosAutoDeleteHours });
  return data;
};
