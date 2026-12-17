import { createContext, useContext, useState } from "react";

const PanelLockContext = createContext();

const UNLOCK_STORAGE_KEY = "hoodly_panel_unlocked";
const DEFAULT_UNLOCK_CODE = "HOODLY2026";
export const UNLOCKED_ALLOWED_PATHS = ["/users"];

export const PanelLockProvider = ({ children }) => {
  const [isUnlocked, setIsUnlocked] = useState(() => {
    try {
      return localStorage.getItem(UNLOCK_STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });

  const unlockPanel = (enteredCode) => {
    const expected =
      (typeof localStorage !== "undefined" &&
        localStorage.getItem("hoodly_panel_unlock_code")) ||
      DEFAULT_UNLOCK_CODE;
    if (String(enteredCode || "").trim().toUpperCase() === expected.toUpperCase()) {
      setIsUnlocked(true);
      try {
        localStorage.setItem(UNLOCK_STORAGE_KEY, "true");
      } catch {
        // ignore storage errors
      }
      return { success: true };
    }
    return { success: false, error: "Invalid unlock code. Please contact Admin." };
  };

  const lockPanel = () => {
    setIsUnlocked(false);
    try {
      localStorage.removeItem(UNLOCK_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  };

  const isPathAllowed = (path) => {
    if (isUnlocked) return true;
    return UNLOCKED_ALLOWED_PATHS.includes(path);
  };

  return (
    <PanelLockContext.Provider
      value={{
        isUnlocked,
        unlockPanel,
        lockPanel,
        isPathAllowed,
      }}
    >
      {children}
    </PanelLockContext.Provider>
  );
};

export const usePanelLock = () => useContext(PanelLockContext);
