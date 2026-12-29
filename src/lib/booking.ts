export type ClassKind = "one_to_one" | "group";

export type Slot = {
  kind: ClassKind;
  title: string | null;
  starts_at: string;
  ends_at: string;
  capacity: number;
  spots_left: number;
};

export type Booking = {
  id: string;
  student_id: string;
  kind: ClassKind;
  starts_at: string;
  ends_at: string;
  status: "confirmed" | "cancelled";
  title: string | null;
  meeting_url: string | null;
  student_note: string | null;
};

export type TeacherSettings = {
  timezone: string;
  meeting_url: string | null;
  min_notice_hours: number;
  booking_window_days: number;
};

export const KIND_LABEL: Record<ClassKind, string> = {
  one_to_one: "One-to-one",
  group: "Small group",
};

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** YYYY-MM-DD for an instant, as seen in a timezone. */
/** Time zones Tila can teach from. Booking times are shown in the one she picks. */
export const US_TIME_ZONES = [
  ["America/New_York", "Eastern (New York, Syracuse)"],
  ["America/Chicago", "Central (Chicago)"],
  ["America/Denver", "Mountain (Denver)"],
  ["America/Phoenix", "Mountain, no daylight saving (Phoenix)"],
  ["America/Los_Angeles", "Pacific (Los Angeles)"],
  ["America/Anchorage", "Alaska (Anchorage)"],
  ["Pacific/Honolulu", "Hawaii (Honolulu)"],
] as const;

/** "Eastern time" for a US zone; the raw name otherwise. */
export function timeZoneLabel(tz: string) {
  const label = US_TIME_ZONES.find(([z]) => z === tz)?.[1];
  return label ? `${label.split(" (")[0].replace(", no daylight saving", "")} time` : tz.replace(/_/g, " ");
}

export function dayKey(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

/** Adds days to a YYYY-MM-DD string. */
export function addDays(key: string, days: number) {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function formatTime(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}

export function formatDay(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone, weekday: "long", day: "numeric", month: "long" }).format(new Date(iso));
}

/** Weekday + date for a YYYY-MM-DD key (no timezone shift). */
export function formatDayKey(key: string, opts: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...opts }).format(new Date(`${key}T12:00:00Z`));
}

export function isClassKind(value: unknown): value is ClassKind {
  return value === "one_to_one" || value === "group";
}
