export type OvertimeEntry = {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationMinutes: number;
  notes?: string;
};

export type Settings = {
  regularWorkStart: string;
  regularWorkEnd: string;
  referenceWorkingSaturday: string;
  saturdayWorkStart: string;
  saturdayWorkEnd: string;
  overtimeHourlyRate: number;
  timeFormat: 'HH:MM' | 'decimal';
  notificationDays?: string[];
  notificationTime?: string;
};
