import { addMinutes, format, parse, startOfDay, isBefore, isAfter, addDays } from 'date-fns';

export function generateSlots(
  date: string,
  clinicStart: string, // "09:30"
  clinicEnd: string,   // "17:30"
  duration: number,    // minutes, e.g. 60
  activePhysiosCount: number
) {
  const slots = [];
  let current = parse(`${date} ${clinicStart}`, 'yyyy-MM-dd HH:mm', new Date());
  const end = parse(`${date} ${clinicEnd}`, 'yyyy-MM-dd HH:mm', new Date());

  while (isBefore(current, end)) {
    const slotEnd = addMinutes(current, duration);
    if (isAfter(slotEnd, end)) break;

    slots.push({
      start_time: format(current, 'HH:mm'),
      end_time: format(slotEnd, 'HH:mm'),
      slot_capacity: activePhysiosCount,
      available_capacity: activePhysiosCount,
      is_blocked: false,
    });

    current = slotEnd;
  }

  return slots;
}

/** The next `total` working days, starting today, skipping Sundays. */
export function getBookableDays(total: number) {
  const days = [];
  const today = startOfDay(new Date());
  let count = 0;
  let offset = 0;
  
  while (count < total) {
    const day = addDays(today, offset);
    // Skip Sundays (0)
    if (day.getDay() !== 0) {
      days.push(day);
      count++;
    }
    offset++;
  }
  return days;
}
