export interface PaymentEntry {
  id: string;
  amount: number;
  entry_kind: 'payment' | 'reversal';
}

export type FinancialStatus = 'À venir' | 'Partiellement payé' | 'En retard' | 'Soldé';

export interface EnrollmentBalance {
  totalPaid: number;
  remaining: number;
  status: FinancialStatus;
}

function toMillimes(amount: number): number {
  return Math.round((Number.isFinite(amount) ? amount : 0) * 1000);
}

export function calculateEnrollmentBalance(totalAmount: number, payments: PaymentEntry[], dueDate: string, today: string): EnrollmentBalance {
  const distinct = new Map(payments.map((payment) => [payment.id, payment]));
  const paidMillimes = [...distinct.values()].reduce((total, payment) => {
    return total + (payment.entry_kind === 'payment' ? toMillimes(payment.amount) : -toMillimes(payment.amount));
  }, 0);
  const totalMillimes = toMillimes(totalAmount);
  const remainingMillimes = Math.max(totalMillimes - paidMillimes, 0);
  const totalPaid = Math.max(paidMillimes, 0) / 1000;
  const remaining = remainingMillimes / 1000;
  const status: FinancialStatus = remaining === 0
    ? 'Soldé'
    : dueDate < today
      ? 'En retard'
      : totalPaid > 0
        ? 'Partiellement payé'
        : 'À venir';
  return { totalPaid, remaining, status };
}

export function calculateEndDate(startDate: string, durationMonths: number): string {
  const [year, month, day] = startDate.split('-').map(Number);
  const endDate = new Date(Date.UTC(year, month - 1 + durationMonths, day));
  if (endDate.getUTCDate() !== day) endDate.setUTCDate(0);
  endDate.setUTCDate(endDate.getUTCDate() - 1);
  return endDate.toISOString().slice(0, 10);
}