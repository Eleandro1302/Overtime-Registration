import React, { useState, useMemo } from "react";
import { useAppContext } from "../context/AppContext";
import { formatDuration, calculateOvertime } from "../utils/dateUtils";
import { OvertimeEntry } from "../types";
import {
  format,
  parseISO,
  isSameDay,
  isSameWeek,
  isSameMonth,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
} from "date-fns";
import { enGB } from "date-fns/locale";
import { FileText, Download, Filter, Trash2, Edit2, Check, X, Clock, Hash } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export const Reports: React.FC = () => {
  const { entries, settings, deleteEntry, updateEntry, updateSettings } = useAppContext();
  console.log("Reports entries:", entries);
  const [filterType, setFilterType] = useState<
    "day" | "week" | "month" | "all"
  >("month");
  const [selectedDate, setSelectedDate] = useState(
    format(new Date(), "yyyy-MM-dd"),
  );

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<OvertimeEntry>>({});
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const filteredEntries = useMemo(() => {
    const targetDate = parseISO(selectedDate);
    return entries
      .filter((entry) => {
        const entryDate = parseISO(entry.date);
        switch (filterType) {
          case "day":
            return isSameDay(entryDate, targetDate);
          case "week":
            return isSameWeek(entryDate, targetDate, { locale: enGB });
          case "month":
            return isSameMonth(entryDate, targetDate);
          case "all":
            return true;
          default:
            return true;
        }
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [entries, filterType, selectedDate]);

  const totalMinutes = useMemo(() => {
    return filteredEntries.reduce(
      (acc, curr) => acc + curr.durationMinutes,
      0,
    );
  }, [filteredEntries]);

  const confirmDelete = () => {
    if (deleteConfirmId) {
      deleteEntry(deleteConfirmId);
      setDeleteConfirmId(null);
    }
  };

  const exportPDF = () => {
    const doc = new jsPDF();

    let title = "Overtime Report";
    if (filterType === "day")
      title += ` - ${format(parseISO(selectedDate), "dd/MM/yyyy")}`;
    if (filterType === "week")
      title += ` - Week of ${format(startOfWeek(parseISO(selectedDate), { locale: enGB }), "dd/MM")} to ${format(endOfWeek(parseISO(selectedDate), { locale: enGB }), "dd/MM")}`;
    if (filterType === "month")
      title += ` - ${format(parseISO(selectedDate), "MMMM yyyy", { locale: enGB })}`;

    doc.setFontSize(16);
    doc.text(title, 14, 22);

    doc.setFontSize(11);
    doc.text(
      `Total Hours: ${formatDuration(totalMinutes, "HH:MM")} (${formatDuration(totalMinutes, "decimal")})`,
      14,
      32,
    );
    if (settings.overtimeHourlyRate > 0) {
      const totalValue = (totalMinutes / 60) * settings.overtimeHourlyRate;
      doc.text(`Total Value: £${totalValue.toFixed(2)}`, 14, 38);
    }

    const tableData = filteredEntries.map((entry) => [
      format(parseISO(entry.date), "dd/MM/yyyy"),
      entry.startTime,
      entry.endTime,
      `${formatDuration(entry.durationMinutes, "HH:MM")} / ${formatDuration(entry.durationMinutes, "decimal")}`,
      entry.notes || "-",
    ]);

    autoTable(doc, {
      startY: 45,
      head: [["Date", "Start", "End", "Duration", "Notes"]],
      body: tableData,
      theme: "grid",
      headStyles: { fillColor: [37, 99, 235] },
    });

    doc.save(`overtime-report-${filterType}.pdf`);
  };

  const handleEditClick = (entry: OvertimeEntry) => {
    setEditingId(entry.id);
    setEditForm({
      date: entry.date,
      startTime: entry.startTime,
      endTime: entry.endTime,
      notes: entry.notes,
    });
  };

  const handleSaveEdit = () => {
    if (editingId && editForm.date && editForm.startTime && editForm.endTime) {
      const durationMinutes = calculateOvertime(
        editForm.date,
        editForm.startTime,
        editForm.endTime,
        settings
      );
      updateEntry(editingId, {
        date: editForm.date,
        startTime: editForm.startTime,
        endTime: editForm.endTime,
        notes: editForm.notes,
        durationMinutes,
      });
      setEditingId(null);
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditForm({});
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold text-slate-800">Reports</h2>
        <div className="flex gap-2">
          <button
            onClick={exportPDF}
            disabled={filteredEntries.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            <Download className="w-4 h-4" />
            Export PDF
          </button>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col sm:flex-row gap-4 items-end">
        <div className="w-full sm:w-auto flex-1">
          <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            View
          </label>
          <select
            value={filterType}
            onChange={(e) =>
              setFilterType(e.target.value as "day" | "week" | "month" | "all")
            }
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-slate-50 focus:bg-white"
          >
            <option value="day">By Day</option>
            <option value="week">By Week</option>
            <option value="month">By Month</option>
            <option value="all">Total Accumulated</option>
          </select>
        </div>

        {filterType !== "all" && (
          <div className="w-full sm:w-auto flex-1">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Reference Date
            </label>
            <input
              type={filterType === "month" ? "month" : "date"}
              value={
                filterType === "month"
                  ? selectedDate.substring(0, 7)
                  : selectedDate
              }
              onChange={(e) => {
                const val = e.target.value;
                setSelectedDate(filterType === "month" ? `${val}-01` : val);
              }}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-slate-50 focus:bg-white"
            />
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
          <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-600" />
            Records Found ({filteredEntries.length})
          </h3>
          <div className="text-right">
            <span className="text-sm text-slate-500 block">
              Total in period
            </span>
            <span className="text-xl font-bold text-blue-600 block">
              {formatDuration(totalMinutes, "HH:MM")}
            </span>
            <span className="text-xs text-slate-400 font-medium block">
              {formatDuration(totalMinutes, "decimal")}
            </span>
          </div>
        </div>

        {filteredEntries.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            No records found for this period.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="p-4 font-semibold text-slate-600">Date</th>
                  <th className="p-4 font-semibold text-slate-600">Period</th>
                  <th className="p-4 font-semibold text-slate-600">Duration</th>
                  <th className="p-4 font-semibold text-slate-600">
                    Notes
                  </th>
                  <th className="p-4 font-semibold text-slate-600 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredEntries.map((entry) => (
                  <tr
                    key={entry.id}
                    className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors"
                  >
                    {editingId === entry.id ? (
                      <>
                        <td className="p-4">
                          <input
                            type="date"
                            value={editForm.date || ""}
                            onChange={(e) =>
                              setEditForm({ ...editForm, date: e.target.value })
                            }
                            className="w-full px-2 py-1 rounded border border-slate-200"
                          />
                        </td>
                        <td className="p-4 flex items-center gap-2">
                          <input
                            type="time"
                            value={editForm.startTime || ""}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                startTime: e.target.value,
                              })
                            }
                            className="w-24 px-2 py-1 rounded border border-slate-200"
                          />
                          <span className="text-slate-400">to</span>
                          <input
                            type="time"
                            value={editForm.endTime || ""}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                endTime: e.target.value,
                              })
                            }
                            className="w-24 px-2 py-1 rounded border border-slate-200"
                          />
                        </td>
                        <td className="p-4 font-bold text-blue-600">
                          -
                        </td>
                        <td className="p-4">
                          <input
                            type="text"
                            value={editForm.notes || ""}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                notes: e.target.value,
                              })
                            }
                            className="w-full px-2 py-1 rounded border border-slate-200"
                            placeholder="Notes..."
                          />
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={handleSaveEdit}
                              className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                              title="Save"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              onClick={handleCancelEdit}
                              className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg transition-colors"
                              title="Cancel"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="p-4 text-slate-800 font-medium">
                          {format(parseISO(entry.date), "dd/MM/yyyy")}
                        </td>
                        <td className="p-4 text-slate-600">
                          <span className="bg-slate-100 px-2 py-1 rounded text-sm font-mono">
                            {entry.startTime}
                          </span>
                          <span className="mx-2 text-slate-400">to</span>
                          <span className="bg-slate-100 px-2 py-1 rounded text-sm font-mono">
                            {entry.endTime}
                          </span>
                        </td>
                        <td className="p-4 font-bold text-blue-600">
                          <div className="flex flex-col">
                            <span>{formatDuration(entry.durationMinutes, "HH:MM")}</span>
                            <span className="text-xs text-slate-400 font-normal">
                              {formatDuration(entry.durationMinutes, "decimal")}
                            </span>
                          </div>
                        </td>
                        <td
                          className="p-4 text-slate-500 text-sm max-w-xs truncate"
                          title={entry.notes}
                        >
                          {entry.notes || "-"}
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => handleEditClick(entry)}
                              className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                              title="Edit"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeleteConfirmId(entry.id)}
                              className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {deleteConfirmId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl">
            <h3 className="text-lg font-bold text-slate-800 mb-2">Confirm Deletion</h3>
            <p className="text-slate-600 mb-6">Are you sure you want to delete this record? This action cannot be undone.</p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
