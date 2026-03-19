import {
  format,
  parse,
  differenceInMinutes,
  differenceInWeeks,
  parseISO,
  isSaturday,
  isSunday,
  lastDayOfMonth,
  subDays,
  isSameMonth,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  min,
  max,
} from "date-fns";
import { Settings } from "../types";

export const calculateDuration = (
  startTime: string,
  endTime: string,
): number => {
  const start = parse(startTime, "HH:mm", new Date());
  let end = parse(endTime, "HH:mm", new Date());

  if (end < start) {
    end = new Date(end.getTime() + 24 * 60 * 60 * 1000);
  }

  return differenceInMinutes(end, start);
};

export const isWorkingSaturday = (date: Date, referenceDateStr: string): boolean => {
  if (!referenceDateStr) return false;
  const refDate = parseISO(referenceDateStr);
  const weeksDiff = Math.abs(differenceInWeeks(date, refDate));
  return weeksDiff % 2 === 0;
};

export const calculateOvertime = (
  dateStr: string,
  startTime: string,
  endTime: string,
  settings: Settings
): number => {
  const date = parse(dateStr, 'yyyy-MM-dd', new Date());
  const start = parse(startTime, "HH:mm", date);
  let end = parse(endTime, "HH:mm", date);

  if (end < start) {
    end = new Date(end.getTime() + 24 * 60 * 60 * 1000);
  }

  if (isSunday(date)) {
    return differenceInMinutes(end, start);
  }

  if (isSaturday(date)) {
    if (isWorkingSaturday(date, settings.referenceWorkingSaturday)) {
      const satStart = parse(settings.saturdayWorkStart, "HH:mm", date);
      const satEnd = parse(settings.saturdayWorkEnd, "HH:mm", date);
      let overtime = 0;
      if (start < satStart) overtime += differenceInMinutes(min([end, satStart]), start);
      if (end > satEnd) overtime += differenceInMinutes(end, max([start, satEnd]));
      return Math.max(0, overtime);
    } else {
      return differenceInMinutes(end, start);
    }
  }

  const regularStart = parse(settings.regularWorkStart, "HH:mm", date);
  const regularEnd = parse(settings.regularWorkEnd, "HH:mm", date);

  let overtimeMinutes = 0;

  if (start < regularStart) {
    overtimeMinutes += differenceInMinutes(min([end, regularStart]), start);
  }

  if (end > regularEnd) {
    overtimeMinutes += differenceInMinutes(end, max([start, regularEnd]));
  }

  return Math.max(0, overtimeMinutes);
};

export const formatDuration = (
  minutes: number,
  formatType: "HH:MM" | "decimal",
): string => {
  if (formatType === "decimal") {
    return (minutes / 60).toFixed(2) + "h";
  }
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
};

export const getLastBusinessDayOfMonth = (
  date: Date,
  settings: Settings,
): Date => {
  let lastDay = lastDayOfMonth(date);

  while (true) {
    if (isSunday(lastDay)) {
      lastDay = subDays(lastDay, 1);
    } else if (isSaturday(lastDay) && !isWorkingSaturday(lastDay, settings.referenceWorkingSaturday)) {
      lastDay = subDays(lastDay, 1);
    } else {
      break;
    }
  }

  return lastDay;
};
