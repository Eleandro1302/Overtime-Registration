import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { calculateOvertime, formatDuration } from '../utils/dateUtils';
import { format, parseISO, eachDayOfInterval, getDay } from 'date-fns';
import { Save, Clock, Calendar, FileText, CheckSquare, Square } from 'lucide-react';

const DAYS_OF_WEEK = [
  { id: 1, label: 'Mon' },
  { id: 2, label: 'Tue' },
  { id: 3, label: 'Wed' },
  { id: 4, label: 'Thu' },
  { id: 5, label: 'Fri' },
  { id: 6, label: 'Sat' },
  { id: 0, label: 'Sun' },
];

export const EntryForm: React.FC = () => {
  const { addEntry, settings } = useAppContext();
  const [isPeriod, setIsPeriod] = useState(false);
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [selectedDays, setSelectedDays] = useState<number[]>([1, 2, 3, 4, 5]);
  
  const [startTime, setStartTime] = useState(settings.regularWorkEnd);
  const [endTime, setEndTime] = useState(() => {
    const [h, m] = settings.regularWorkEnd.split(':').map(Number);
    const endH = (h + 1) % 24;
    return `${endH.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
  });
  const [notes, setNotes] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const toggleDay = (dayId: number) => {
    setSelectedDays(prev => 
      prev.includes(dayId) ? prev.filter(d => d !== dayId) : [...prev, dayId]
    );
  };

  // Preview calculation for the first selected day (or start date)
  const previewDuration = startTime && endTime ? calculateOvertime(startDate, startTime, endTime, settings) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!startTime || !endTime) return;

    let datesToProcess: string[] = [];

    if (isPeriod) {
      if (!startDate || !endDate) return;
      const start = parseISO(startDate);
      const end = parseISO(endDate);
      
      if (end < start) {
        alert('End date must be greater than or equal to start date.');
        return;
      }

      const interval = eachDayOfInterval({ start, end });
      datesToProcess = interval
        .filter(date => selectedDays.includes(getDay(date)))
        .map(date => format(date, 'yyyy-MM-dd'));
    } else {
      if (!startDate) return;
      datesToProcess = [startDate];
    }

    let addedCount = 0;

    datesToProcess.forEach(dateStr => {
      const durationMinutes = calculateOvertime(dateStr, startTime, endTime, settings);
      if (durationMinutes > 0) {
        addEntry({
          date: dateStr,
          startTime,
          endTime,
          durationMinutes,
          notes
        });
        addedCount++;
      }
    });

    if (addedCount > 0) {
      setSuccessMessage(`${addedCount} record(s) saved successfully!`);
      // Reset to defaults instead of empty
      setStartTime(settings.regularWorkEnd);
      const [h, m] = settings.regularWorkEnd.split(':').map(Number);
      const endH = (h + 1) % 24;
      setEndTime(`${endH.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`);
      setNotes('');
      setTimeout(() => setSuccessMessage(''), 4000);
    } else {
      alert('No overtime was calculated for the selected period (check standard hours).');
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-slate-50/50">
          <h2 className="text-2xl font-bold text-slate-800">Register Overtime</h2>
          <p className="text-slate-500 mt-1">Enter your worked hours. The system will automatically calculate overtime based on your standard schedule ({settings.regularWorkStart} to {settings.regularWorkEnd}).</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {successMessage && (
            <div className="bg-green-50 text-green-700 p-4 rounded-xl border border-green-200 flex items-center gap-3">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              {successMessage}
            </div>
          )}

          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <button
                type="button"
                onClick={() => setIsPeriod(!isPeriod)}
                className="flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
              >
                {isPeriod ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                Select period (multiple days)
              </button>
            </div>

            {isPeriod ? (
              <div className="space-y-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-slate-400" />
                      Start Date
                    </label>
                    <input
                      type="date"
                      required
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-slate-400" />
                      End Date
                    </label>
                    <input
                      type="date"
                      required
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-white"
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Apply only on these days of the week:
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {DAYS_OF_WEEK.map(day => (
                      <button
                        key={day.id}
                        type="button"
                        onClick={() => toggleDay(day.id)}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                          selectedDays.includes(day.id)
                            ? 'bg-blue-100 text-blue-700 border border-blue-200'
                            : 'bg-white text-slate-500 border border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {day.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  Date
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-slate-50 focus:bg-white"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-400" />
                  Work Start
                </label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-slate-50 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-400" />
                  Work End
                </label>
                <input
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-slate-50 focus:bg-white"
                />
              </div>
            </div>

            {previewDuration > 0 && (
              <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex justify-between items-center">
                <span className="text-blue-800 font-medium">Calculated Overtime (per day):</span>
                <div className="text-right">
                  <span className="text-2xl font-bold text-blue-600 block">
                    {formatDuration(previewDuration, "HH:MM")}
                  </span>
                  <span className="text-sm text-blue-400 font-medium">
                    {formatDuration(previewDuration, "decimal")}
                  </span>
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center gap-2">
                <FileText className="w-4 h-4 text-slate-400" />
                Notes (Optional)
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="Ex: Client meeting, project wrap-up..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-slate-50 focus:bg-white resize-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={!startDate || !startTime || !endTime || previewDuration <= 0}
            className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-3 px-4 rounded-xl font-medium hover:bg-blue-700 focus:ring-4 focus:ring-blue-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="w-5 h-5" />
            Save Record(s)
          </button>
        </form>
      </div>
    </div>
  );
};
