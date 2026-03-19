import React, { createContext, useContext, useState, useEffect } from "react";
import { OvertimeEntry, Settings } from "../types";

interface AppState {
  entries: OvertimeEntry[];
  settings: Settings;
  addEntry: (entry: Omit<OvertimeEntry, "id">) => void;
  updateEntry: (id: string, entry: Partial<OvertimeEntry>) => void;
  deleteEntry: (id: string) => void;
  updateSettings: (settings: Partial<Settings>) => void;
  isAuthenticated: boolean;
  user: { email?: string; name?: string; picture?: string } | null;
  isSyncing: boolean;
  connectDrive: () => Promise<void>;
  logoutDrive: () => Promise<void>;
  syncWithDrive: () => Promise<void>;
}

const defaultSettings: Settings = {
  regularWorkStart: "08:00",
  regularWorkEnd: "17:00",
  referenceWorkingSaturday: "2024-01-06",
  saturdayWorkStart: "08:00",
  saturdayWorkEnd: "14:00",
  overtimeHourlyRate: 0,
  timeFormat: "HH:MM",
  notificationDays: [],
  notificationTime: "18:00",
};

const AppContext = createContext<AppState | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [entries, setEntries] = useState<OvertimeEntry[]>(() => {
    const saved = localStorage.getItem("overtime_entries");
    return saved ? JSON.parse(saved) : [];
  });

  const [settings, setSettings] = useState<Settings>(() => {
    const saved = localStorage.getItem("overtime_settings");
    if (saved) {
      const parsed = JSON.parse(saved);
      return { ...defaultSettings, ...parsed };
    }
    return defaultSettings;
  });

  const [isAuthenticated, setIsAuthenticated] = useState(true);
  const [user, setUser] = useState<{ email?: string; name?: string; picture?: string } | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  // Initial Auth Check - Removed as login is disabled
  const checkAuth = async () => {
    setIsAuthenticated(true);
  };

  useEffect(() => {
    // checkAuth(); // Removed
  }, []);

  // Sync to LocalStorage
  useEffect(() => {
    localStorage.setItem("overtime_entries", JSON.stringify(entries));
    if (isAuthenticated) {
      saveToDrive();
    }
  }, [entries, isAuthenticated]);

  useEffect(() => {
    localStorage.setItem("overtime_settings", JSON.stringify(settings));
    if (isAuthenticated) {
      saveToDrive();
    }
  }, [settings, isAuthenticated]);

  const saveToDrive = async () => {
    setIsSyncing(true);
    try {
      await fetch("/api/drive/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entries, settings }),
      });
    } catch (error) {
      console.error("Drive save failed:", error);
    } finally {
      setIsSyncing(false);
    }
  };

  const loadFromDrive = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch("/api/drive/load");
      const { data } = await res.json();
      if (data) {
        if (data.entries) setEntries(data.entries);
        if (data.settings) setSettings(data.settings);
      }
    } catch (error) {
      console.error("Drive load failed:", error);
    } finally {
      setIsSyncing(false);
    }
  };

  const connectDrive = async () => {
    try {
      const res = await fetch("/api/auth/google/url");
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to get auth URL");
      }
      const { url } = await res.json();
      const width = 600;
      const height = 700;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;
      
      window.open(
        url, 
        "google_auth", 
        `width=${width},height=${height},left=${left},top=${top}`
      );
    } catch (error) {
      console.error("Failed to get auth URL:", error);
      alert("Erro ao conectar com o Google. Verifique se as credenciais foram configuradas corretamente.");
    }
  };

  const logoutDrive = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setIsAuthenticated(false);
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const syncWithDrive = async () => {
    if (isAuthenticated) {
      await loadFromDrive();
    }
  };

  const addEntry = (entry: Omit<OvertimeEntry, "id">) => {
    const newEntry = {
      ...entry,
      id:
        Date.now().toString(36) + Math.random().toString(36).substring(2),
    };
    setEntries((prev) => [...prev, newEntry]);
  };

  const updateEntry = (id: string, updated: Partial<OvertimeEntry>) => {
    setEntries((prev) =>
      prev.map((e) => (e.id === id ? { ...e, ...updated } : e)),
    );
  };

  const deleteEntry = (id: string) => {
    setEntries((prev) => {
      const newEntries = prev.filter((e) => e.id !== id);
      return newEntries;
    });
  };

  const updateSettings = (updated: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...updated }));
  };

  return (
    <AppContext.Provider
      value={{
        entries,
        settings,
        addEntry,
        updateEntry,
        deleteEntry,
        updateSettings,
        isAuthenticated,
        user,
        isSyncing,
        connectDrive,
        logoutDrive,
        syncWithDrive,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context)
    throw new Error("useAppContext must be used within AppProvider");
  return context;
};
