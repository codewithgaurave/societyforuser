import { createContext, useContext, useState } from "react";
import { verifyUserPanelLockKeyApi } from "../apis/auth";

const PanelLockContext = createContext();

const UNLOCKED_PATHS_STORAGE_KEY = "hoodly_panel_unlocked_paths_v2";
const DEFAULT_UNLOCK_CODE = "HOODLY2026";
export const UNLOCKED_ALLOWED_PATHS = ["/users"];

export const PanelLockProvider = ({ children }) => {
  const [unlockedPaths, setUnlockedPaths] = useState(() => {
    try {
      const raw = localStorage.getItem(UNLOCKED_PATHS_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const persistPaths = (nextPaths) => {
    try {
      localStorage.setItem(UNLOCKED_PATHS_STORAGE_KEY, JSON.stringify(nextPaths));
    } catch {
      // ignore storage errors
    }
  };

  const unlockSection = async (path, enteredCode) => {
    const clean = String(enteredCode || "").trim();
    if (!clean) {
      return { success: false, error: "Please enter unlock code." };
    }
    try {
      const res = await verifyUserPanelLockKeyApi(clean);
      if (res?.valid) {
        setUnlockedPaths((prev) => {
          if (prev.includes(path)) return prev;
          const next = [...prev, path];
          persistPaths(next);
          return next;
        });
        return { success: true };
      }
      return { success: false, error: res?.message || "Invalid unlock code. Please contact Admin." };
    } catch (err) {
      if (err?.response?.status === 403 || err?.response?.status === 400) {
        return {
          success: false,
          error: err?.response?.data?.message || "Invalid unlock code. Please contact Admin.",
        };
      }
      // Fallback only if server route is unreachable
      if (clean.toUpperCase() === DEFAULT_UNLOCK_CODE.toUpperCase()) {
        setUnlockedPaths((prev) => {
          if (prev.includes(path)) return prev;
          const next = [...prev, path];
          persistPaths(next);
          return next;
        });
        return { success: true };
      }
      return { success: false, error: "Invalid unlock code. Please contact Admin." };
    }
  };

  const lockSection = (path) => {
    setUnlockedPaths((prev) => {
      const next = prev.filter((p) => p !== path);
      persistPaths(next);
      return next;
    });
  };

  const lockAllSections = () => {
    setUnlockedPaths([]);
    try {
      localStorage.removeItem(UNLOCKED_PATHS_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  };

  const isPathAllowed = (path) => {
    if (UNLOCKED_ALLOWED_PATHS.includes(path)) return true;
    return unlockedPaths.includes(path);
  };

  return (
    <PanelLockContext.Provider
      value={{
        unlockedPaths,
        unlockSection,
        lockSection,
        lockAllSections,
        isPathAllowed,
      }}
    >
      {children}
    </PanelLockContext.Provider>
  );
};

export const usePanelLock = () => useContext(PanelLockContext);
