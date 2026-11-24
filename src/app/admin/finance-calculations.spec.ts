import { calculateEndDate, calculateEnrollmentBalance, PaymentEntry } from './finance-calculations';

describe('finance calculations', () => {
  it('calculates partial payments of 100 DT then 30 DT on 290 DT', () => {
    const payments: PaymentEntry[] = [
      { id: 'p-1', amount: 100, entry_kind: 'payment' },
      { id: 'p-2', amount: 30, entry_kind: 'payment' }
    ];
    expect(calculateEnrollmentBalance(290, payments, '2026-12-01', '2026-11-01'))
      .toEqual({ totalPaid: 130, remaining: 160, status: 'Partiellement payé' });
  });

  it('does not count the same payment twice and nets a reversal once', () => {
    const payments: PaymentEntry[] = [
      { id: 'p-1', amount: 100, entry_kind: 'payment' },
      { id: 'p-1', amount: 100, entry_kind: 'payment' },
      { id: 'r-1', amount: 30, entry_kind: 'reversal' }
    ];
    expect(calculateEnrollmentBalance(290, payments, '2026-12-01', '2026-11-01'))
      .toEqual({ totalPaid: 70, remaining: 220, status: 'Partiellement payé' });
  });

  it('restores the full balance after a payment is reversed', () => {
    const payments: PaymentEntry[] = [
      { id: 'p-1', amount: 100, entry_kind: 'payment' },
      { id: 'r-1', amount: 100, entry_kind: 'reversal' }
    ];
    expect(calculateEnrollmentBalance(100, payments, '2026-12-01', '2026-11-01'))
      .toEqual({ totalPaid: 0, remaining: 100, status: 'À venir' });
  });

  it('reports overdue, upcoming and settled balances', () => {
    expect(calculateEnrollmentBalance(100, [], '2026-10-31', '2026-11-01').status).toBe('En retard');
    expect(calculateEnrollmentBalance(100, [], '2026-11-02', '2026-11-01').status).toBe('À venir');
    expect(calculateEnrollmentBalance(100, [{ id: 'p-1', amount: 100, entry_kind: 'payment' }], '2026-10-31', '2026-11-01').status).toBe('Soldé');
  });

  it('calculates the end date from the formula duration while preserving a valid day', () => {
    expect(calculateEndDate('2026-01-15', 3)).toBe('2026-04-14');
    expect(calculateEndDate('2026-01-31', 1)).toBe('2026-02-27');
  });
});