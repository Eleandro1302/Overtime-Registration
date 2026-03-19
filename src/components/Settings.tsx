import React, { useState } from "react";
import { useAppContext } from "../context/AppContext";
import {
  Save,
  Settings as SettingsIcon,
  Clock,
  Calendar,
  DollarSign,
  Cloud,
  LogOut,
  RefreshCw,
} from "lucide-react";

export const Settings: React.FC = () => {
  const {
    settings,
    updateSettings,
    isAuthenticated,
    user,
    isSyncing,
    connectDrive,
    logoutDrive,
    syncWithDrive,
  } = useAppContext();
  const [localSettings, setLocalSettings] = useState(settings);
  const [successMessage, setSuccessMessage] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(localSettings);
    setSuccessMessage("Settings saved successfully!");
    setTimeout(() => setSuccessMessage(""), 3000);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-slate-50/50">
          <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Cloud className="w-6 h-6 text-blue-600" />
            Cloud Storage
          </h2>
          <p className="text-slate-500 mt-1">
            Sync your data with Google Drive to access it from any device.
          </p>
        </div>
        <div className="p-6">
          {!isAuthenticated ? (
            <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100 text-center">
              <Cloud className="w-12 h-12 text-blue-400 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-blue-900 mb-2">
                Connect Google Drive
              </h3>
              <p className="text-blue-700 text-sm mb-6">
                Your data will be stored securely in your own Google Drive
                (App Data folder).
              </p>
              <button
                onClick={connectDrive}
                className="inline-flex items-center gap-2 bg-blue-600 text-white py-2.5 px-6 rounded-xl font-medium hover:bg-blue-700 transition-all shadow-sm"
              >
                Connect Now
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-green-50 rounded-2xl border border-green-100">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center overflow-hidden border-2 border-white shadow-sm">
                    {user?.picture ? (
                      <img src={user.picture} alt={user.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <Cloud className="w-6 h-6 text-green-600" />
                    )}
                  </div>
                  <div>
                    <p className="font-bold text-green-900">{user?.name || "Connected"}</p>
                    <p className="text-xs text-green-700">
                      {user?.email || "Syncing with Google Drive"}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={syncWithDrive}
                    disabled={isSyncing}
                    className="p-2 text-slate-500 hover:text-blue-600 hover:bg-white rounded-lg transition-all disabled:opacity-50"
                    title="Sync Now"
                  >
                    <RefreshCw
                      className={`w-5 h-5 ${isSyncing ? "animate-spin" : ""}`}
                    />
                  </button>
                  <button
                    onClick={logoutDrive}
                    className="p-2 text-slate-500 hover:text-red-600 hover:bg-white rounded-lg transition-all"
                    title="Disconnect"
                  >
                    <LogOut className="w-5 h-5" />
                  </button>
                </div>
              </div>
              {isSyncing && (
                <p className="text-xs text-slate-400 text-center animate-pulse">
                  Syncing data...
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-slate-50/50">
          <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <SettingsIcon className="w-6 h-6 text-blue-600" />
            General Settings
          </h2>
          <p className="text-slate-500 mt-1">
            Customize the calculation and display of your overtime.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {successMessage && (
            <div className="bg-green-50 text-green-700 p-4 rounded-xl border border-green-200 flex items-center gap-3">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              {successMessage}
            </div>
          )}

          <div className="space-y-6">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-400" />
                  Standard Work Hours
                </label>
                <p className="text-xs text-slate-500 mb-3">
                  Hours logged outside this period will be counted as overtime.
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Start</label>
                <input
                  type="time"
                  value={localSettings.regularWorkStart}
                  onChange={(e) =>
                    setLocalSettings({
                      ...localSettings,
                      regularWorkStart: e.target.value,
                    })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">End</label>
                <input
                  type="time"
                  value={localSettings.regularWorkEnd}
                  onChange={(e) =>
                    setLocalSettings({
                      ...localSettings,
                      regularWorkEnd: e.target.value,
                    })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-white"
                />
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  Working Saturday Schedule
                </label>
                <p className="text-xs text-slate-500 mb-3">
                  Select a reference Saturday that you worked. The system will automatically calculate every other Saturday as a working Saturday.
                </p>
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">Reference Working Saturday</label>
                <input
                  type="date"
                  value={localSettings.referenceWorkingSaturday}
                  onChange={(e) =>
                    setLocalSettings({
                      ...localSettings,
                      referenceWorkingSaturday: e.target.value,
                    })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Start</label>
                <input
                  type="time"
                  value={localSettings.saturdayWorkStart}
                  onChange={(e) =>
                    setLocalSettings({
                      ...localSettings,
                      saturdayWorkStart: e.target.value,
                    })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">End</label>
                <input
                  type="time"
                  value={localSettings.saturdayWorkEnd}
                  onChange={(e) =>
                    setLocalSettings({
                      ...localSettings,
                      saturdayWorkEnd: e.target.value,
                    })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-white"
                />
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
              <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-400" />
                Notification Preferences
              </label>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Reminder Time</label>
                  <input
                    type="time"
                    value={localSettings.notificationTime || "18:00"}
                    onChange={(e) =>
                      setLocalSettings({
                        ...localSettings,
                        notificationTime: e.target.value,
                      })
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Reminder Days</label>
                  <div className="grid grid-cols-4 gap-2">
                    {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((day) => (
                      <button
                        key={day}
                        type="button"
                        onClick={() => {
                          const days = localSettings.notificationDays || [];
                          const newDays = days.includes(day)
                            ? days.filter((d) => d !== day)
                            : [...days, day];
                          setLocalSettings({ ...localSettings, notificationDays: newDays });
                        }}
                        className={`px-2 py-2 rounded-lg text-xs font-medium transition-all ${
                          (localSettings.notificationDays || []).includes(day)
                            ? "bg-blue-600 text-white"
                            : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {day}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
              <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-slate-400" />
                Overtime Hourly Rate (£)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={localSettings.overtimeHourlyRate}
                onChange={(e) =>
                  setLocalSettings({
                    ...localSettings,
                    overtimeHourlyRate: Number(e.target.value),
                  })
                }
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-white"
                placeholder="Ex: 25.50"
              />
              <p className="text-xs text-slate-500 mt-2">
                Leave as 0 if you don't want to calculate financial values.
              </p>
            </div>
          </div>

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-3 px-4 rounded-xl font-medium hover:bg-blue-700 focus:ring-4 focus:ring-blue-500/20 transition-all"
          >
            <Save className="w-5 h-5" />
            Save Settings
          </button>
        </form>
      </div>
    </div>
  );
};
