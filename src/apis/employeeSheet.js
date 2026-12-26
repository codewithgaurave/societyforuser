import http from "./http";

const LOCAL_STORAGE_KEY = "hoodly_employee_sheet_rows_v1";

const readLocalRows = () => {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const writeLocalRows = (rows) => {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(rows));
  } catch {
    // ignore storage errors
  }
};

export const listEmployeeSheetRowsApi = async () => {
  try {
    const { data } = await http.get("/api/employee-sheet");
    const rows = data?.rows || [];
    writeLocalRows(rows);
    return rows;
  } catch {
    return readLocalRows();
  }
};

export const saveEmployeeSheetBulkApi = async (rows) => {
  writeLocalRows(rows);
  try {
    const { data } = await http.post("/api/employee-sheet/bulk", { rows });
    const saved = data?.rows || rows;
    writeLocalRows(saved);
    return saved;
  } catch {
    // Local backup already saved
    return rows;
  }
};

export const deleteEmployeeSheetRowApi = async (id, remainingRows) => {
  writeLocalRows(remainingRows);
  if (id && !String(id).startsWith("temp_")) {
    try {
      await http.delete(`/api/employee-sheet/${id}`);
    } catch {
      // ignore if offline or server not restarted yet
    }
  }
};
