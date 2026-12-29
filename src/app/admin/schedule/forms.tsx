"use client";

import { useActionState, useState } from "react";
import { addRule, blockDay, saveSettings, type FormState } from "../actions";
import { US_TIME_ZONES, WEEKDAYS, type TeacherSettings } from "@/lib/booking";

const field =
  "w-full rounded-sm border border-line bg-surface px-3 py-2.5 text-ink outline-none focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-focus/30";

function Status({ state }: { state: FormState }) {
  if (state.error) return <p role="alert" className="text-sm text-danger">{state.error}</p>;
  if (state.ok) return <p role="status" className="text-sm text-ink">{state.ok}</p>;
  return null;
}

export function SettingsForm({ settings }: { settings: TeacherSettings }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSettings, {});
  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2">
      <label className="space-y-1.5">
        <span className="text-sm text-muted">Your time zone</span>
        <select name="timezone" defaultValue={settings.timezone} required className={field}>
          {!US_TIME_ZONES.some(([tz]) => tz === settings.timezone) && <option value={settings.timezone}>{settings.timezone}</option>}
          {US_TIME_ZONES.map(([tz, label]) => (
            <option key={tz} value={tz}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="space-y-1.5">
        <span className="text-sm text-muted">Video meeting link (Zoom or Meet)</span>
        <input name="meeting_url" type="url" defaultValue={settings.meeting_url ?? ""} placeholder="https://" className={field} />
      </label>
      <label className="space-y-1.5">
        <span className="text-sm text-muted">Minimum notice (hours)</span>
        <input name="min_notice_hours" type="number" min={0} max={168} defaultValue={settings.min_notice_hours} className={field} />
      </label>
      <label className="space-y-1.5">
        <span className="text-sm text-muted">Students can book up to (days ahead)</span>
        <input name="booking_window_days" type="number" min={1} max={90} defaultValue={settings.booking_window_days} className={field} />
      </label>
      <div className="flex items-center gap-4 sm:col-span-2">
        <button disabled={pending} className="btn btn-solid">{pending ? "Saving…" : "Save settings"}</button>
        <Status state={state} />
      </div>
    </form>
  );
}

export function RuleForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(addRule, {});
  const [kind, setKind] = useState("one_to_one");
  return (
    <form action={action} className="space-y-5">
      <fieldset>
        <legend className="text-sm text-muted">Days</legend>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {WEEKDAYS.map((d, i) => (
            <label key={d} className="press px-3 py-2 text-sm">
              <input type="checkbox" name="weekday" value={i} className="visually-hidden" />
              {d.slice(0, 3)}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-5 sm:grid-cols-4">
        <label className="space-y-1.5">
          <span className="text-sm text-muted">Kind</span>
          <select name="kind" value={kind} onChange={(e) => setKind(e.target.value)} className={field}>
            <option value="one_to_one">One-to-one</option>
            <option value="group">Small group</option>
          </select>
        </label>
        <label className="space-y-1.5">
          <span className="text-sm text-muted">From</span>
          <input name="start_time" type="time" required defaultValue="09:00" className={field} />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm text-muted">Until</span>
          <input name="end_time" type="time" required defaultValue="12:00" className={field} />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm text-muted">Each class (minutes)</span>
          <input name="slot_minutes" type="number" min={15} max={240} step={5} defaultValue={60} className={field} />
        </label>
      </div>
      {kind === "group" && (
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="space-y-1.5">
            <span className="text-sm text-muted">Class name</span>
            <input name="title" placeholder="e.g. Grade 10 maths" className={field} />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm text-muted">Places per class</span>
            <input name="capacity" type="number" min={2} max={100} defaultValue={6} className={field} />
          </label>
        </div>
      )}
      <div className="flex items-center gap-4">
        <button disabled={pending} className="btn btn-solid">{pending ? "Adding…" : "Add hours"}</button>
        <Status state={state} />
      </div>
    </form>
  );
}

export function BlockDayForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(blockDay, {});
  return (
    <form action={action} className="flex flex-wrap items-end gap-4">
      <label className="space-y-1.5">
        <span className="text-sm text-muted">Date</span>
        <input name="day" type="date" required className={field} />
      </label>
      <label className="min-w-48 flex-1 space-y-1.5">
        <span className="text-sm text-muted">Reason (only you see this)</span>
        <input name="reason" className={field} />
      </label>
      <button disabled={pending} className="btn">{pending ? "Blocking…" : "Block day"}</button>
      <Status state={state} />
    </form>
  );
}
