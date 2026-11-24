export interface AppointmentDayCell {
  date: string;
  day: number;
}

export type AppointmentDayState = 'past' | 'closed' | 'full' | 'available';

export function getAppointmentMonthCells(month: string): (AppointmentDayCell | null)[] {
  const [year, monthNumber] = month.split('-').map(Number);
  if (!year || !monthNumber || monthNumber < 1 || monthNumber > 12) return [];
  const firstDay = new Date(Date.UTC(year, monthNumber - 1, 1));
  const mondayOffset = (firstDay.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  return [
    ...Array<null>(mondayOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => ({
      date: `${year}-${String(monthNumber).padStart(2, '0')}-${String(index + 1).padStart(2, '0')}`,
      day: index + 1
    }))
  ];
}

export function getAppointmentDayState(
  date: string,
  weekdays: number[],
  available: boolean,
  today: string
): AppointmentDayState {
  if (date < today) return 'past';
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  const isoWeekday = day === 0 ? 7 : day;
  if (!weekdays.includes(isoWeekday)) return 'closed';
  return available ? 'available' : 'full';
}