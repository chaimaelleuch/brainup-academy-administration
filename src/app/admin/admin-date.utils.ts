export const WEEKDAYS = new Map<number, string>([
  [0, 'Dimanche'], [1, 'Lundi'], [2, 'Mardi'], [3, 'Mercredi'],
  [4, 'Jeudi'], [5, 'Vendredi'], [6, 'Samedi']
]);

export function todayInTunis(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Tunis', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(new Date());
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${value('year')}-${value('month')}-${value('day')}`;
}

export function dateKeyInTunis(value: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Tunis', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(new Date(value));
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function formatDateInTunis(value: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Africa/Tunis', day: '2-digit', month: '2-digit', year: 'numeric'
  }).format(new Date(value));
}

export function toTunisTimestamp(date: string, time: string): string {
  return `${date}T${time}:00+01:00`;
}

export function timeInTunis(value: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Africa/Tunis', hour: '2-digit', minute: '2-digit', hour12: false
  }).format(new Date(value));
}

export function shiftDate(date: string, amount: number): string {
  const shifted = new Date(`${date}T12:00:00Z`);
  shifted.setUTCDate(shifted.getUTCDate() + amount);
  return shifted.toISOString().slice(0, 10);
}

export function dateTimeInputInTunis(value: string): string {
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Africa/Tunis', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false
  }).formatToParts(new Date(value));
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}`;
}