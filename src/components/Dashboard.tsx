import React from "react";
import { useAppContext } from "../context/AppContext";
import { formatDuration, getLastBusinessDayOfMonth } from "../utils/dateUtils";
import { format, isSameMonth, isSameYear, parseISO, subMonths } from "date-fns";
import { enGB } from "date-fns/locale";
import {
  Clock,
  Calendar,
  TrendingUp,
  DollarSign,
  Download,
} from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export const Dashboard: React.FC = () => {
  const { entries, settings } = useAppContext();
  const today = new Date();

  // Current Month Stats
  const currentMonthEntries = entries.filter((e) =>
    isSameMonth(parseISO(e.date), today),
  );
  const currentMonthMinutes = currentMonthEntries.reduce(
    (acc, curr) => acc + curr.durationMinutes,
    0,
  );
  const currentMonthValue =
    (currentMonthMinutes / 60) * settings.overtimeHourlyRate;

  // Year Stats
  const currentYearEntries = entries.filter((e) =>
    isSameYear(parseISO(e.date), today),
  );
  const currentYearMinutes = currentYearEntries.reduce(
    (acc, curr) => acc + curr.durationMinutes,
    0,
  );

  // Next Closing Date
  let nextClosingDate = getLastBusinessDayOfMonth(
    today,
    settings,
  );
  if (today > nextClosingDate) {
    const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);
    nextClosingDate = getLastBusinessDayOfMonth(
      nextMonth,
      settings,
    );
  }

  // History (Last 3 months)
  const history = [1, 2, 3].map((monthsAgo) => {
    const date = subMonths(today, monthsAgo);
    const monthEntries = entries.filter((e) =>
      isSameMonth(parseISO(e.date), date),
    );
    const minutes = monthEntries.reduce(
      (acc, curr) => acc + curr.durationMinutes,
      0,
    );
    return {
      month: format(date, "MMM/yyyy", { locale: enGB }),
      minutes,
    };
  });

  const exportCurrentMonthPDF = () => {
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text(
      `Overtime Report - ${format(today, "MMMM yyyy", { locale: enGB })}`,
      14,
      22,
    );

    doc.setFontSize(11);
    doc.text(
      `Total Hours: ${formatDuration(currentMonthMinutes, settings.timeFormat)}`,
      14,
      32,
    );
    if (settings.overtimeHourlyRate > 0) {
      doc.text(`Total Value: £${currentMonthValue.toFixed(2)}`, 14, 38);
    }

    const tableData = currentMonthEntries
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((entry) => [
        format(parseISO(entry.date), "dd/MM/yyyy"),
        entry.startTime,
        entry.endTime,
        formatDuration(entry.durationMinutes, settings.timeFormat),
        entry.notes || "-",
      ]);

    autoTable(doc, {
      startY: 45,
      head: [["Date", "Start", "End", "Duration", "Notes"]],
      body: tableData,
      theme: "grid",
      headStyles: { fillColor: [37, 99, 235] },
    });

    doc.save(`overtime-${format(today, "yyyy-MM")}.pdf`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold text-slate-800">Dashboard</h2>
        <button
          onClick={exportCurrentMonthPDF}
          disabled={currentMonthEntries.length === 0}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Download className="w-4 h-4" />
          Export Current Month
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Current Month</p>
              <div className="flex flex-col">
                <p className="text-2xl font-bold text-slate-800">
                  {formatDuration(currentMonthMinutes, "HH:MM")}
                </p>
                <p className="text-sm text-slate-400 font-medium">
                  {formatDuration(currentMonthMinutes, "decimal")}
                </p>
              </div>
            </div>
          </div>
        </div>

        {settings.overtimeHourlyRate > 0 && (
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-green-50 text-green-600 rounded-xl">
                <DollarSign className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Current Month Value
                </p>
                <p className="text-2xl font-bold text-slate-800">
                  £{currentMonthValue.toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">
                Year to Date
              </p>
              <div className="flex flex-col">
                <p className="text-2xl font-bold text-slate-800">
                  {formatDuration(currentYearMinutes, "HH:MM")}
                </p>
                <p className="text-sm text-slate-400 font-medium">
                  {formatDuration(currentYearMinutes, "decimal")}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-orange-50 text-orange-600 rounded-xl">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">
                Next Closing Date
              </p>
              <p className="text-lg font-bold text-slate-800">
                {format(nextClosingDate, "dd/MM/yyyy")}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <h3 className="text-lg font-semibold text-slate-800 mb-6">
          History (Last 3 Months)
        </h3>
        <div className="space-y-4">
          {history.map((item, index) => (
            <div
              key={index}
              className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-100"
            >
              <span className="font-medium text-slate-700 capitalize">
                {item.month}
              </span>
              <div className="text-right">
                <span className="font-bold text-slate-900 block">
                  {formatDuration(item.minutes, "HH:MM")}
                </span>
                <span className="text-xs text-slate-400 font-medium block">
                  {formatDuration(item.minutes, "decimal")}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
