import { getAppointmentDayState, getAppointmentMonthCells } from './appointment-calendar.utils';

describe('appointment calendar utilities', () => {
  it('builds a Monday-first month grid with every calendar date', () => {
    const cells = getAppointmentMonthCells('2026-11');
    const dates = cells.filter((cell) => cell !== null);
    expect(cells[0]).toBeNull();
    expect(dates.length).toBe(30);
    expect(dates[0]).toEqual({ date: '2026-11-01', day: 1 });
    expect(dates[29]).toEqual({ date: '2026-11-30', day: 30 });
  });

  it('distinguishes past, closed, full and available dates', () => {
    const weekdays = [1, 2, 3, 4, 5, 6];
    expect(getAppointmentDayState('2026-10-27', weekdays, true, '2026-10-28')).toBe('past');
    expect(getAppointmentDayState('2026-11-01', weekdays, false, '2026-10-28')).toBe('closed');
    expect(getAppointmentDayState('2026-11-02', weekdays, false, '2026-10-28')).toBe('full');
    expect(getAppointmentDayState('2026-11-02', weekdays, true, '2026-10-28')).toBe('available');
  });

  it('returns an empty grid for an invalid month', () => {
    expect(getAppointmentMonthCells('2026-13')).toEqual([]);
  });
});