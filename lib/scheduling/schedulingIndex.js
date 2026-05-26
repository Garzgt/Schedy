// lib/scheduling/schedulingIndex.js
// ============================================================
// SCHEDULING INDEX
// PSU Sto. Tomas Campus
//
// Replaces O(n) linear scans of existingEntries with O(1)/O(k)
// indexed lookups during the generation hot loop.
//
// Hot-path operations it accelerates:
//   • isTeacherAvailableOnDay / isWithinTeacherAvailability  → O(1) Map lookup
//   • getTeacherOccupiedSlots                                → O(k) where k ≈ 3-5
//   • isVenueFree                                            → O(k)
//   • getTeacherScheduledUnits / getTeacherDays              → O(1)
//
// Usage:
//   const idx = SchedulingIndex.fromEntries(existingEntries)
//                               .buildAvailability(availability);
//   idx.addEntry(blueprint);     // O(1) after each placement
// ============================================================

import { isTimeOverlap, timeToMinutes } from './timeSlotUtils.js';

// ── Private map helpers ────────────────────────────────────────

function addToMap(map, id, day, entry) {
  if (!id) return;
  if (!map.has(id)) map.set(id, new Map());
  const byDay = map.get(id);
  if (!byDay.has(day)) byDay.set(day, []);
  byDay.get(day).push(entry);
}

function removeFromMap(map, id, day, entry) {
  const slots = map.get(id)?.get(day);
  if (!slots) return;
  const i = slots.indexOf(entry);
  if (i !== -1) slots.splice(i, 1);
}

function isFreeInMap(map, id, day, start, end) {
  const slots = map.get(id)?.get(day);
  if (!slots || slots.length === 0) return true;
  for (const e of slots) {
    if (isTimeOverlap(start, end, e.start_time, e.end_time)) return false;
  }
  return true;
}

function getSlotsFromMap(map, id, day) {
  const raw = map.get(id)?.get(day);
  if (!raw || raw.length === 0) return [];
  return raw.map((e) => ({ start_time: e.start_time, end_time: e.end_time }));
}

// ── SchedulingIndex ────────────────────────────────────────────

export class SchedulingIndex {
  constructor() {
    // entry maps: resourceId → Map<day, entry[]>
    this._t = new Map(); // teacher
    this._v = new Map(); // venue
    this._s = new Map(); // section

    // static availability (never changes during generation)
    this._availDays = new Map(); // teacherId → Set<day>
    this._availWin  = new Map(); // teacherId → Map<day, {start_time, end_time}>

    // teacher load tracking (incrementally maintained)
    this._unitKeys = new Map(); // teacherId → Map<"secId|subjId", units>
    this._hours    = new Map(); // teacherId → total hours (number)

    // section scheduling stats
    this._dayLoad  = new Map(); // day → total entry count (all sections)
    this._sSubDays = new Map(); // sectionId → Map<subjectId, Set<day>>
  }

  // ── Factories ────────────────────────────────────────────────

  static fromEntries(entries = []) {
    const idx = new SchedulingIndex();
    for (const e of (entries || [])) idx.addEntry(e);
    return idx;
  }

  buildAvailability(availability = []) {
    for (const rec of (availability || [])) {
      if (!rec.teacher_id || !rec.day) continue;

      if (!this._availDays.has(rec.teacher_id))
        this._availDays.set(rec.teacher_id, new Set());
      this._availDays.get(rec.teacher_id).add(rec.day);

      if (!this._availWin.has(rec.teacher_id))
        this._availWin.set(rec.teacher_id, new Map());
      this._availWin.get(rec.teacher_id).set(rec.day, {
        start_time : rec.start_time,
        end_time   : rec.end_time,
      });
    }
    return this;
  }

  // ── Write ops (O(1) amortized) ────────────────────────────────

  addEntry(e) {
    if (!e || !e.day) return;

    addToMap(this._t, e.teacher_id, e.day, e);

    // OFF CAMPUS is a virtual venue with unlimited capacity — skip venue index
    const venueName = e.venue?.name ?? e._venue?.name ?? null;
    if (e.venue_id && venueName !== 'OFF CAMPUS') {
      addToMap(this._v, e.venue_id, e.day, e);
    }

    if (e.section_id) addToMap(this._s, e.section_id, e.day, e);

    // Day-load counter
    this._dayLoad.set(e.day, (this._dayLoad.get(e.day) ?? 0) + 1);

    // Section-subject-days for O(1) getSectionSubjectDays
    if (e.section_id && e.subject_id) {
      if (!this._sSubDays.has(e.section_id))
        this._sSubDays.set(e.section_id, new Map());
      const subjMap = this._sSubDays.get(e.section_id);
      if (!subjMap.has(e.subject_id)) subjMap.set(e.subject_id, new Set());
      subjMap.get(e.subject_id).add(e.day);
    }

    // Track teacher units (deduped by section+subject pair)
    if (e.teacher_id) {
      const key = `${e.section_id}|${e.subject_id}`;
      if (!this._unitKeys.has(e.teacher_id))
        this._unitKeys.set(e.teacher_id, new Map());
      const umap = this._unitKeys.get(e.teacher_id);
      if (!umap.has(key)) {
        const units = Number(
          e.subject?.credit_units ??
          e._subject?.credit_units ??
          0
        );
        umap.set(key, units);
      }

      const dur =
        (timeToMinutes(e.end_time) - timeToMinutes(e.start_time)) / 60;
      this._hours.set(
        e.teacher_id,
        (this._hours.get(e.teacher_id) ?? 0) + dur
      );
    }
  }

  removeEntry(e) {
    if (!e || !e.day) return;

    removeFromMap(this._t, e.teacher_id, e.day, e);

    const venueName = e.venue?.name ?? e._venue?.name ?? null;
    if (e.venue_id && venueName !== 'OFF CAMPUS') {
      removeFromMap(this._v, e.venue_id, e.day, e);
    }

    if (e.section_id) removeFromMap(this._s, e.section_id, e.day, e);

    // Day-load counter
    this._dayLoad.set(e.day, Math.max(0, (this._dayLoad.get(e.day) ?? 0) - 1));

    // Section-subject-days: only remove the day entry when no more slots remain
    if (e.section_id && e.subject_id) {
      const stillOnDay = this._s.get(e.section_id)?.get(e.day)
        ?.some(s => s.subject_id === e.subject_id) ?? false;
      if (!stillOnDay) {
        this._sSubDays.get(e.section_id)?.get(e.subject_id)?.delete(e.day);
      }
    }

    if (e.teacher_id) {
      const key = `${e.section_id}|${e.subject_id}`;
      const tDayMap = this._t.get(e.teacher_id);
      let stillExists = false;
      if (tDayMap) {
        for (const slots of tDayMap.values()) {
          if (
            slots.some(
              (s) =>
                s.section_id === e.section_id &&
                s.subject_id === e.subject_id
            )
          ) {
            stillExists = true;
            break;
          }
        }
      }
      if (!stillExists) {
        this._unitKeys.get(e.teacher_id)?.delete(key);
      }

      const dur =
        (timeToMinutes(e.end_time) - timeToMinutes(e.start_time)) / 60;
      this._hours.set(
        e.teacher_id,
        Math.max(0, (this._hours.get(e.teacher_id) ?? 0) - dur)
      );
    }
  }

  // Rebuild index keeping only entries NOT belonging to the given section IDs.
  // Called during rebalance — infrequent, so full rebuild is acceptable.
  removeForSections(sectionIds) {
    const idSet = new Set(sectionIds);
    const keep  = new Set();

    for (const [, byDay] of this._t) {
      for (const [, slots] of byDay) {
        for (const e of slots) {
          if (!idSet.has(e.section_id)) keep.add(e);
        }
      }
    }

    this._t        = new Map();
    this._v        = new Map();
    this._s        = new Map();
    this._unitKeys = new Map();
    this._hours    = new Map();
    this._dayLoad  = new Map();
    this._sSubDays = new Map();

    for (const e of keep) this.addEntry(e);
  }

  // ── Time conflict checks (O(k) where k = slots on that day) ──

  isTeacherFree(teacherId, day, start, end) {
    return isFreeInMap(this._t, teacherId, day, start, end);
  }

  isVenueFree(venueId, day, start, end) {
    return isFreeInMap(this._v, venueId, day, start, end);
  }

  isSectionFree(sectionId, day, start, end) {
    return isFreeInMap(this._s, sectionId, day, start, end);
  }

  // ── Occupied slot getters (O(1) lookup + O(k) map) ───────────

  getSectionOccupied(sectionId, day) {
    return getSlotsFromMap(this._s, sectionId, day);
  }

  getTeacherOccupied(teacherId, day) {
    return getSlotsFromMap(this._t, teacherId, day);
  }

  getVenueOccupied(venueId, day) {
    return getSlotsFromMap(this._v, venueId, day);
  }

  // ── Teacher stats (O(1)) ──────────────────────────────────────

  getTeacherDays(teacherId) {
    const byDay = this._t.get(teacherId);
    if (!byDay) return [];
    const days = [];
    for (const [day, slots] of byDay) {
      if (slots.length > 0) days.push(day);
    }
    return days;
  }

  getTeacherDayCount(teacherId) {
    return this.getTeacherDays(teacherId).length;
  }

  getTeacherUnits(teacherId) {
    const umap = this._unitKeys.get(teacherId);
    if (!umap) return 0;
    let total = 0;
    for (const u of umap.values()) total += u;
    return total;
  }

  getTeacherHours(teacherId) {
    return this._hours.get(teacherId) ?? 0;
  }

  // ── Static availability lookups (O(1)) ───────────────────────

  isTeacherAvailableOnDay(teacherId, day) {
    return this._availDays.get(teacherId)?.has(day) ?? false;
  }

  getTeacherAvailabilityWindow(teacherId, day) {
    return this._availWin.get(teacherId)?.get(day) ?? null;
  }

  getTeacherAvailableDays(teacherId) {
    return [...(this._availDays.get(teacherId) ?? [])];
  }

  isWithinAvailability(teacherId, day, start, end) {
    const win = this._availWin.get(teacherId)?.get(day);
    if (!win) return false;
    return (
      timeToMinutes(start) >= timeToMinutes(win.start_time) &&
      timeToMinutes(end)   <= timeToMinutes(win.end_time)
    );
  }

  // ── Section scheduling stats (O(1) or O(days)) ───────────────

  getDayLoad(day) {
    return this._dayLoad.get(day) ?? 0;
  }

  getSectionDays(sectionId) {
    const byDay = this._s.get(sectionId);
    if (!byDay) return [];
    const days = [];
    for (const [day, slots] of byDay) {
      if (slots.length > 0) days.push(day);
    }
    return days;
  }

  getSectionEntryCountOnDay(sectionId, day) {
    return this._s.get(sectionId)?.get(day)?.length ?? 0;
  }

  getSectionSubjectsOnDay(sectionId, day) {
    const slots = this._s.get(sectionId)?.get(day);
    if (!slots || slots.length === 0) return new Set();
    const subjs = new Set();
    for (const e of slots) {
      if (e.subject_id) subjs.add(e.subject_id);
    }
    return subjs;
  }

  getSectionSubjectDays(sectionId, subjectId) {
    return this._sSubDays.get(sectionId)?.get(subjectId) ?? new Set();
  }
}
