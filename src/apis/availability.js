// src/apis/availability.js
import http from "./http";

// ADMIN / PUBLIC: Get all availability
// GET /api/availability
export const listAvailability = async () => {
  const { data } = await http.get("/api/availability");
  if (Array.isArray(data)) return data;
  return data?.availability || [];
};

// ADMIN ONLY: Toggle worker availability
// PATCH /api/availability/admin/toggle/:userId
export const toggleUserAvailabilityApi = async (userId, isAvailable) => {
  const { data } = await http.patch(`/api/availability/admin/toggle/${userId}`, { isAvailable });
  return data;
};

// ADMIN ONLY: Add availability slot for a provider
// POST /api/availability/admin/user/:userId
export const adminAddAvailabilityApi = async (userId, payload) => {
  const { data } = await http.post(`/api/availability/admin/user/${userId}`, payload);
  return data;
};

// ADMIN ONLY: Update availability slot
// PUT /api/availability/admin/:id
export const adminUpdateAvailabilityApi = async (id, payload) => {
  const { data } = await http.put(`/api/availability/admin/${id}`, payload);
  return data;
};

// ADMIN ONLY: Delete availability slot
// DELETE /api/availability/admin/:id
export const adminDeleteAvailabilityApi = async (id) => {
  const { data } = await http.delete(`/api/availability/admin/${id}`);
  return data;
};
