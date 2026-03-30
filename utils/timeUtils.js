import { SCHEDULE_START, SCHEDULE_END, SLOT_INTERVAL } from './constants';

// "07:30" -> total minutes from midnight
export function timeToMinutes(timeStr) {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

// minutes -> "07:30"
export function minutesToTime(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// Generate all 30-min time slots for the schedule grid
export function generateTimeSlots() {
  const slots = [];
  const start = timeToMinutes(SCHEDULE_START);
  const end   = timeToMinutes(SCHEDULE_END);
  for (let t = start; t < end; t += SLOT_INTERVAL) {
    slots.push(minutesToTime(t));
  }
  return slots;
}

// How many 30-min slots does a block span?
export function getSlotSpan(startTime, endTime) {
  return (timeToMinutes(endTime) - timeToMinutes(startTime)) / SLOT_INTERVAL;
}

// Which slot index does a time fall on?
export function getSlotIndex(timeStr) {
  return (timeToMinutes(timeStr) - timeToMinutes(SCHEDULE_START)) / SLOT_INTERVAL;
}

// Do two time ranges overlap?
export function timesOverlap(startA, endA, startB, endB) {
  return timeToMinutes(startA) < timeToMinutes(endB) &&
         timeToMinutes(endA)   > timeToMinutes(startB);
}

// Add hours to a time string
export function addHours(timeStr, hours) {
  return minutesToTime(timeToMinutes(timeStr) + hours * 60);
}