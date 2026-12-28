// src/apis/auth.js
import http from "./http";

// ---- ADMIN LOGIN ONLY ----
// POST /api/admin/login
// Body: { adminId, password }
// Response: { message, admin, token }
export const adminLogin = async ({ adminId, password, panelType = "operator" }) => {
  const { data } = await http.post("/api/admin/login", {
    adminId,
    password,
    panelType,
  });

  return data; // { message, admin, token }
};

export const updateMyAdminCredentialsApi = async ({
  currentPassword,
  newAdminId,
  newPassword,
}) => {
  const { data } = await http.put("/api/admin/me/credentials", {
    currentPassword,
    newAdminId,
    newPassword,
  });
  return data;
};

export const verifyUserPanelLockKeyApi = async (code) => {
  const { data } = await http.post("/api/admin/verify-user-panel-lock-key", { code });
  return data;
};
