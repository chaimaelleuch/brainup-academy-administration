import { DecimalPipe } from '@angular/common';
import { Component, computed, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import {
  AdminAccount,
  AdminEnrollment,
  AdminOperationsService,
  AdminPayment,
  AdminReceipt
} from '../../admin/admin-operations.service';

import {
  formatDateInTunis,
  todayInTunis
} from '../../admin/admin-date.utils';

import { ReceiptPdfService } from '../../admin/receipt-pdf.service';
import { PermissionDirective } from '../../auth/permission.directive';

import {
  DataTableComponent,
  TableAction,
  TableColumn
} from '../data-table/data-table.component';

type PaymentView = 'outstanding' | 'settled' | 'all';
type PaymentSort = 'due' | 'amount' | 'last-payment';

@Component({
  selector: 'app-admin-payments',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DataTableComponent,
    DecimalPipe,
    PermissionDirective
  ],
  templateUrl: './admin-payments.component.html',
  styleUrl: './admin-payments.component.css'
})
export class AdminPaymentsComponent implements OnInit {

  // =========================
  // DONNÉES
  // =========================

  readonly enrollments = signal<AdminEnrollment[]>([]);
  readonly accounts = signal<AdminAccount[]>([]);

  // Modes de paiement définis directement dans Angular.
  // Aucune table payment_modes n'est nécessaire.
  readonly paymentModes = signal<{ name: string }[]>([
    { name: 'Espèces' },
    { name: 'Virement bancaire' },
    { name: 'TPE' },
    { name: 'Chèque' }
  ]);

  readonly loading = signal(true);
  readonly saving = signal(false);

  readonly error = signal('');
  readonly notice = signal('');

  readonly query = signal('');
  readonly view = signal<PaymentView>('outstanding');
  readonly sort = signal<PaymentSort>('due');

  // =========================
  // DIALOGUES
  // =========================

  readonly showFollowup = signal(false);
  readonly showPayment = signal(false);

  readonly historyEntry = signal<AdminEnrollment | null>(null);
  readonly history = signal<AdminPayment[]>([]);
  readonly receipts = signal<AdminReceipt[]>([]);

  readonly activeEnrollment = signal<AdminEnrollment | null>(null);
  readonly reverseTarget = signal<AdminPayment | null>(null);

  readonly paymentRequestId = signal('');

  // =========================
  // FORMULAIRES
  // =========================

  readonly followupForm;
  readonly paymentForm;
  readonly reverseForm;

  readonly today = todayInTunis();

  // =========================
  // FILTRAGE ET TRI
  // =========================

  readonly filteredRows = computed(() => {

    const filter = this.query()
      .trim()
      .toLocaleLowerCase('fr');

    const rows = this.enrollments()
      .filter((entry) => {

        const open = Number(entry.remaining_amount) > 0.0005;

        const visible =
          this.view() === 'all' ||
          (
            this.view() === 'outstanding'
              ? open
              : !open
          );

        return visible && (
          !filter ||
          [
            entry.parent_name,
            entry.child_name,
            entry.phone,
            entry.enrollment_number
          ].some((value) =>
            String(value ?? '')
              .toLocaleLowerCase('fr')
              .includes(filter)
          )
        );

      })
      .map((entry) => ({
        ...entry,
        days_late: this.daysLate(entry.next_due_date),

        last_payment_label: entry.last_payment_at
          ? formatDateInTunis(entry.last_payment_at)
          : 'Aucun',

        promise_label: entry.next_promise_date
          ? formatDateInTunis(entry.next_promise_date)
          : '—'

      } as Record<string, unknown>));

    if (this.sort() === 'amount') {

      rows.sort((a, b) =>
        Number(b['remaining_amount']) -
        Number(a['remaining_amount'])
      );

    } else if (this.sort() === 'last-payment') {

      rows.sort((a, b) =>
        String(a['last_payment_at'] ?? '')
          .localeCompare(String(b['last_payment_at'] ?? ''))
      );

    } else {

      rows.sort((a, b) =>
        String(a['next_due_date'] ?? '')
          .localeCompare(String(b['next_due_date'] ?? ''))
      );

    }

    return rows;
  });

  // =========================
  // INDICATEURS FINANCIERS
  // =========================

  readonly outstandingCount = computed(() =>
    this.enrollments().filter(
      (entry) => Number(entry.remaining_amount) > 0.0005
    ).length
  );

  readonly totalOutstanding = computed(() =>
    this.enrollments().reduce(
      (sum, entry) =>
        sum + Math.max(
          0,
          Math.round(Number(entry.remaining_amount) * 1000)
        ),
      0
    ) / 1000
  );

  readonly lateCount = computed(() =>
    this.enrollments().filter(
      (entry) =>
        Number(entry.remaining_amount) > 0.0005 &&
        this.daysLate(entry.next_due_date) > 0
    ).length
  );

  // =========================
  // COLONNES DU TABLEAU
  // =========================

  readonly columns: TableColumn[] = [

    { key: 'enrollment_number', label: 'Dossier' },
    { key: 'child_name', label: 'Élève' },
    { key: 'parent_name', label: 'Parent' },
    { key: 'phone', label: 'Téléphone' },

    {
      key: 'plan',
      label: 'Formule',
      value: (row) =>
        (row['plan'] as AdminEnrollment['plan'])?.name ?? '—'
    },

    { key: 'total_amount', label: 'Total (DT)' },
    { key: 'total_paid', label: 'Payé (DT)' },
    { key: 'remaining_amount', label: 'Reste (DT)' },
    { key: 'financial_status', label: 'Situation' },

    {
      key: 'next_due_date',
      label: 'Échéance',
      value: (row) =>
        formatDateInTunis(String(row['next_due_date']))
    },

    { key: 'days_late', label: 'Retard (j)' },
    { key: 'last_payment_label', label: 'Dernier paiement' },

    {
      key: 'last_contact_date',
      label: 'Dernier contact',
      value: (row) =>
        row['last_contact_date']
          ? formatDateInTunis(String(row['last_contact_date']))
          : '—'
    },

    { key: 'promise_label', label: 'Promesse' }

  ];

  // =========================
  // HISTORIQUE DES PAIEMENTS
  // =========================

  readonly paymentColumns: TableColumn[] = [

    { key: 'payment_number', label: 'Référence' },

    {
      key: 'paid_at',
      label: 'Date',
      value: (row) =>
        formatDateInTunis(String(row['paid_at']))
    },

    { key: 'amount', label: 'Montant (DT)' },
    { key: 'payment_method', label: 'Mode' },

    {
      key: 'entry_kind',
      label: 'Type',
      value: (row) =>
        row['entry_kind'] === 'reversal'
          ? `Annulation${row['notes'] ? ': ' + row['notes'] : ''}`
          : 'Versement'
    },

    { key: 'notes', label: 'Note' }

  ];

  // =========================
  // COLONNES DES REÇUS
  // =========================

  readonly receiptColumns: TableColumn[] = [

    { key: 'receipt_number', label: 'Reçu' },

    {
      key: 'issued_at',
      label: 'Date',
      value: (row) =>
        formatDateInTunis(String(row['issued_at']))
    },

    { key: 'payment_amount', label: 'Montant (DT)' },
    { key: 'cumulative_paid', label: 'Cumulé (DT)' },
    { key: 'remaining_balance', label: 'Solde (DT)' }

  ];

  // =========================
  // ACTIONS
  // =========================

  readonly rowActions: TableAction[] = [

    {
      id: 'payment',
      label: 'Encaisser',
      requiredAction: 'create',
      visible: (row) =>
        Number(row['remaining_amount']) > 0.0005
    },

    {
      id: 'followup',
      label: 'Suivi',
      requiredAction: 'update'
    },

    {
      id: 'history',
      label: 'Historique',
      requiredAction: 'view'
    }

  ];

  readonly historyActions: TableAction[] = [

    {
      id: 'receipt',
      label: 'Télécharger reçu',
      requiredAction: 'view',
      visible: (row) =>
        row['entry_kind'] === 'payment'
    },

    {
      id: 'reverse',
      label: 'Annuler avec motif',
      requiredAction: 'delete',
      visible: (row) =>
        row['entry_kind'] === 'payment' &&
        !this.history().some(
          (payment) =>
            payment.reversed_payment_id === row['id']
        )
    }

  ];

  // =========================
  // CONSTRUCTEUR
  // =========================

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly operations: AdminOperationsService,
    private readonly receiptPdf: ReceiptPdfService
  ) {

    this.followupForm = this.formBuilder.nonNullable.group({

      last_contact_date: [
        this.today,
        Validators.required
      ],

      next_due_date: [
        '',
        Validators.required
      ],

      next_promise_date: [''],
      internal_notes: ['']

    });

    this.paymentForm = this.formBuilder.nonNullable.group({

      amount: [
        0,
        [
          Validators.required,
          Validators.min(0.001)
        ]
      ],

      payment_method: [
        'Espèces',
        Validators.required
      ],

      account_id: [
        '',
        Validators.required
      ]

    });

    this.reverseForm = this.formBuilder.nonNullable.group({

      reason: [
        '',
        [
          Validators.required,
          Validators.minLength(5)
        ]
      ]

    });

  }

  // =========================
  // INITIALISATION
  // =========================

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  // =========================
  // CHARGEMENT DES DONNÉES
  // =========================

  async load(): Promise<void> {

    this.loading.set(true);
    this.error.set('');

    try {

      // On charge uniquement les tables existantes.
      // getPaymentModes() a été supprimé.

      const [enrollments, accounts] = await Promise.all([

        this.operations.getEnrollments(),

        this.operations.getAccounts()

      ]);

      this.enrollments.set(enrollments);
      this.accounts.set(accounts);

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.loading.set(false);

    }

  }

  // =========================
  // FILTRES
  // =========================

  chooseView(view: PaymentView): void {
    this.view.set(view);
  }

  // =========================
  // ACTIONS DU TABLEAU
  // =========================

  handleAction(
    event: {
      actionId: string;
      row: Record<string, unknown>;
    }
  ): void {

    const entry = this.enrollments().find(
      (item) => item.id === event.row['id']
    );

    if (!entry) return;

    if (event.actionId === 'payment') {
      this.openPayment(entry);
    }

    if (event.actionId === 'followup') {
      this.openFollowup(entry);
    }

    if (event.actionId === 'history') {
      void this.openHistory(entry);
    }

  }

  // =========================
  // OUVRIR LE FORMULAIRE PAIEMENT
  // =========================

  openPayment(entry: AdminEnrollment): void {

    this.activeEnrollment.set(entry);

    this.paymentRequestId.set(crypto.randomUUID());

    this.showPayment.set(true);

    this.error.set('');

    this.paymentForm.reset({

      amount: Math.max(
        0,
        Number(entry.remaining_amount)
      ),

      payment_method: 'Espèces',

      account_id: this.accounts()[0]?.id ?? ''

    });

  }

  // =========================
  // OUVRIR LE FORMULAIRE SUIVI
  // =========================

  openFollowup(entry: AdminEnrollment): void {

    this.activeEnrollment.set(entry);

    this.showFollowup.set(true);

    this.error.set('');

    this.followupForm.reset({

      last_contact_date: this.today,

      next_due_date: entry.next_due_date,

      next_promise_date:
        entry.next_promise_date ?? '',

      internal_notes:
        entry.internal_notes ?? ''

    });

  }

  // =========================
  // ENREGISTRER LE SUIVI
  // =========================

  async saveFollowup(): Promise<void> {

    const entry = this.activeEnrollment();

    if (
      !entry ||
      this.followupForm.invalid ||
      this.saving()
    ) return;

    this.saving.set(true);
    this.error.set('');

    const value = this.followupForm.getRawValue();

    try {

      await this.operations.updateEnrollment(
        entry.id,
        {
          last_contact_date: value.last_contact_date,
          next_due_date: value.next_due_date,
          next_promise_date:
            value.next_promise_date || null,
          internal_notes:
            value.internal_notes || null
        }
      );

      this.showFollowup.set(false);

      this.notice.set(
        `Suivi de ${entry.child_name} enregistré.`
      );

      await this.load();

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);

    }

  }

  // =========================
  // ENREGISTRER UN PAIEMENT
  // =========================

  async savePayment(): Promise<void> {

    const entry = this.activeEnrollment();

    if (
      !entry ||
      this.paymentForm.invalid ||
      this.saving()
    ) return;

    const value = this.paymentForm.getRawValue();

    if (
      value.amount >
      Number(entry.remaining_amount)
    ) {

      this.error.set(
        'Le versement dépasse le montant restant.'
      );

      return;

    }

    this.saving.set(true);
    this.error.set('');
    this.notice.set('');

    try {

      const result = await this.operations.addPayment(

        entry.id,

        Number(value.amount),

        value.payment_method,

        value.account_id,

        this.paymentRequestId()

      );

      this.notice.set(
        `Versement enregistré. Nouveau solde : ${
          Number(result.remaining_balance).toFixed(3)
        } DT.`
      );

      this.showPayment.set(false);
      this.paymentRequestId.set('');

      try {

        await this.receiptPdf.download(
          await this.operations.getReceiptByPayment(
            result.payment_id
          )
        );

      } catch (error) {

        this.notice.set(
          `${this.notice()} Le reçu est conservé, mais le téléchargement a échoué : ${
            this.errorMessage(error)
          }`
        );

      }

      await this.load();

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);

    }

  }

  // =========================
  // HISTORIQUE
  // =========================

  async openHistory(
    entry: AdminEnrollment
  ): Promise<void> {

    this.historyEntry.set(entry);

    this.history.set([]);
    this.receipts.set([]);

    this.error.set('');

    try {

      const [payments, receipts] = await Promise.all([

        this.operations.getPayments(entry.id),

        this.operations.getReceipts(entry.id)

      ]);

      this.history.set(payments);
      this.receipts.set(receipts);

    } catch (error) {

      this.error.set(this.errorMessage(error));

    }

  }

  // =========================
  // ACTIONS HISTORIQUE
  // =========================

  async handleHistoryAction(
    event: {
      actionId: string;
      row: Record<string, unknown>;
    }
  ): Promise<void> {

    const payment = event.row as AdminPayment;

    if (event.actionId === 'receipt') {

      try {

        await this.receiptPdf.download(
          await this.operations.getReceiptByPayment(
            payment.id
          )
        );

      } catch (error) {

        this.error.set(this.errorMessage(error));

      }

    }

    if (event.actionId === 'reverse') {

      this.reverseTarget.set(payment);

      this.reverseForm.reset({
        reason: ''
      });

    }

  }

  // =========================
  // ANNULER UN PAIEMENT
  // =========================

  async reversePayment(): Promise<void> {

    const payment = this.reverseTarget();

    if (
      !payment ||
      this.reverseForm.invalid ||
      this.saving()
    ) return;

    this.saving.set(true);
    this.error.set('');

    try {

      await this.operations.reversePayment(

        payment.id,

        this.reverseForm.controls.reason.value.trim()

      );

      this.notice.set(
        `Le versement ${payment.payment_number} a été annulé par une écriture inverse traçable.`
      );

      this.reverseTarget.set(null);

      const entry = this.historyEntry();

      if (entry) {
        await this.openHistory(entry);
      }

      await this.load();

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);

    }

  }

  // =========================
  // FERMER LES DIALOGUES
  // =========================

  closeDialogs(): void {

    this.showPayment.set(false);

    this.paymentRequestId.set('');

    this.showFollowup.set(false);

    this.historyEntry.set(null);

    this.reverseTarget.set(null);

    this.activeEnrollment.set(null);

    this.error.set('');

  }

  // =========================
  // CALCUL DES JOURS DE RETARD
  // =========================

  daysLate(value: string | null): number {

    if (!value || value >= this.today) {
      return 0;
    }

    const date = (input: string) => {

      const [year, month, day] =
        input.slice(0, 10).split('-').map(Number);

      return Date.UTC(
        year,
        month - 1,
        day
      );

    };

    return Math.max(
      0,
      Math.floor(
        (date(this.today) - date(value)) / 86400000
      )
    );

  }

  // =========================
  // GESTION DES ERREURS
  // =========================

  private errorMessage(error: unknown): string {

    return error instanceof Error
      ? error.message
      : 'Erreur Supabase. Vérifiez vos permissions puis réessayez.';

  }

}