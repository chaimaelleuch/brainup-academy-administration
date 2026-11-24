
import { Component, computed, OnInit, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import {
  AdminAccount,
  AdminEnrollment,
  AdminOperationsService,
  AdminPayment,
  AdminPlan,
  AdminReceipt
} from '../../admin/admin-operations.service';

import {
  formatDateInTunis,
  todayInTunis
} from '../../admin/admin-date.utils';

import { calculateEndDate } from '../../admin/finance-calculations';
import { ReceiptPdfService } from '../../admin/receipt-pdf.service';
import { PermissionDirective } from '../../auth/permission.directive';

import {
  DataTableComponent,
  TableAction,
  TableColumn
} from '../data-table/data-table.component';

@Component({
  selector: 'app-admin-enrollments',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DataTableComponent,
    DecimalPipe,
    PermissionDirective
  ],
  templateUrl: './admin-enrollments.component.html',
  styleUrl: './admin-enrollments.component.css'
})
export class AdminEnrollmentsComponent implements OnInit {

  // DONNÉES
  readonly enrollments = signal<AdminEnrollment[]>([]);
  readonly plans = signal<AdminPlan[]>([]);
  readonly accounts = signal<AdminAccount[]>([]);

  // Modes de paiement définis directement dans Angular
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

  // FILTRES
  readonly search = signal('');
  readonly planFilter = signal('');
  readonly fromDate = signal('');
  readonly toDate = signal('');

  // FORMULAIRE
  readonly formOpen = signal(false);
  readonly editing = signal<AdminEnrollment | null>(null);
  readonly renewalFrom = signal<AdminEnrollment | null>(null);
  readonly creationRequestId = signal('');

  // HISTORIQUE
  readonly historyEnrollment = signal<AdminEnrollment | null>(null);
  readonly payments = signal<AdminPayment[]>([]);
  readonly receipts = signal<AdminReceipt[]>([]);

  readonly form;

  // ACTIONS DU TABLEAU
  readonly actions: TableAction[] = [
    {
      id: 'edit',
      label: 'Modifier',
      requiredAction: 'update'
    },
    {
      id: 'renew',
      label: 'Renouveler',
      requiredAction: 'create'
    },
    {
      id: 'history',
      label: 'Historique',
      requiredAction: 'view'
    }
  ];

  // COLONNES INSCRIPTIONS
  readonly columns: TableColumn[] = [
    { key: 'child_name', label: 'Élève' },
    { key: 'parent_name', label: 'Parent' },
    { key: 'phone', label: 'Téléphone' },
    { key: 'child_age', label: 'Âge' },

    {
      key: 'plan',
      label: 'Formule',
      value: (row) =>
        (row['plan'] as AdminEnrollment['plan'])?.name ?? '—'
    },

    {
      key: 'enrollment_date',
      label: 'Inscription',
      value: (row) =>
        formatDateInTunis(String(row['enrollment_date']))
    },

    {
      key: 'start_date',
      label: 'Début',
      value: (row) =>
        formatDateInTunis(String(row['start_date']))
    },

    {
      key: 'end_date',
      label: 'Fin',
      value: (row) =>
        formatDateInTunis(String(row['end_date']))
    },

    { key: 'total_amount', label: 'Total (DT)' },
    { key: 'total_paid', label: 'Payé (DT)' },
    { key: 'remaining_amount', label: 'Restant (DT)' },
    { key: 'payment_method', label: 'Mode de paiement' }
  ];

  // COLONNES VERSEMENTS
  readonly paymentColumns: TableColumn[] = [
    { key: 'payment_number', label: 'Versement' },

    {
      key: 'paid_at',
      label: 'Date',
      value: (row) =>
        formatDateInTunis(String(row['paid_at']))
    },

    { key: 'amount', label: 'Montant (DT)' },
    { key: 'payment_method', label: 'Mode' },
    { key: 'entry_kind', label: 'Type' },
    { key: 'notes', label: 'Note' }
  ];

  // COLONNES REÇUS
  readonly receiptColumns: TableColumn[] = [
    { key: 'receipt_number', label: 'Reçu' },

    {
      key: 'issued_at',
      label: 'Émis le',
      value: (row) =>
        formatDateInTunis(String(row['issued_at']))
    },

    { key: 'payment_amount', label: 'Versement (DT)' },
    { key: 'cumulative_paid', label: 'Cumulé (DT)' },
    { key: 'remaining_balance', label: 'Reste (DT)' },
    { key: 'payment_method', label: 'Mode' }
  ];

  // FILTRAGE DES INSCRIPTIONS
  readonly filteredRows = computed(() => {
    const query = this.search()
      .trim()
      .toLocaleLowerCase('fr');

    return this.enrollments().filter((entry) => {

      const matchesSearch =
        !query ||
        [
          entry.parent_name,
          entry.child_name,
          entry.phone,
          entry.enrollment_number
        ].some((value) =>
          String(value ?? '')
            .toLocaleLowerCase('fr')
            .includes(query)
        );

      const formula = entry.plan?.name ?? '';

      return matchesSearch
        && (!this.planFilter() || formula === this.planFilter())
        && (!this.fromDate() || entry.enrollment_date >= this.fromDate())
        && (!this.toDate() || entry.enrollment_date <= this.toDate());

    }) as Record<string, unknown>[];
  });

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly operations: AdminOperationsService,
    private readonly receiptPdf: ReceiptPdfService,
      private readonly router: Router

  ) {

    this.form = this.formBuilder.nonNullable.group({

      parent_name: ['', Validators.required],
      child_name: ['', Validators.required],
      phone: ['', Validators.required],

      address: [''],
      child_age: [''],

      plan_id: ['', Validators.required],

      enrollment_date: [
        todayInTunis(),
        Validators.required
      ],

      start_date: [
        todayInTunis(),
        Validators.required
      ],

      end_date: ['', Validators.required],

      total_amount: [
        0,
        [Validators.required, Validators.min(0)]
      ],

      first_payment: [
        0,
        [Validators.required, Validators.min(0)]
      ],

      payment_method: ['Espèces'],

      account_id: ['']
    });
  }

  // INITIALISATION
  async ngOnInit(): Promise<void> {

  await this.load();

  const interview = history.state?.interviewToEnroll;

  if (interview) {

    this.openNew();

    this.form.patchValue({

      parent_name: interview.parent_name ?? '',
      child_name: interview.child_name ?? '',
      phone: interview.phone ?? '',

      child_age: interview.child_age === null ||
                 interview.child_age === undefined
        ? ''
        : String(interview.child_age)

    });

    // Nettoyer les données de navigation
    const state = { ...history.state };
    delete state.interviewToEnroll;

    history.replaceState(state, '');

  }
}

  // CHARGEMENT DES DONNÉES
  async load(): Promise<void> {

    this.loading.set(true);
    this.error.set('');

    try {

      const [
        enrollments,
        plans,
        accounts
      ] = await Promise.all([

        this.operations.getEnrollments(),
        this.operations.getPlans(),
        this.operations.getAccounts()

      ]);

      this.enrollments.set(enrollments);
      this.plans.set(plans);
      this.accounts.set(accounts);

      if (
        !this.form.controls.account_id.value &&
        accounts.length
      ) {
        this.form.controls.account_id.setValue(accounts[0].id);
      }

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.loading.set(false);

    }
  }

  // NOUVELLE INSCRIPTION
  openNew(): void {

    this.editing.set(null);
    this.renewalFrom.set(null);

    this.creationRequestId.set(crypto.randomUUID());
    this.formOpen.set(true);

    this.form.reset({

      parent_name: '',
      child_name: '',
      phone: '',
      address: '',
      child_age: '',

      plan_id: '',

      enrollment_date: todayInTunis(),
      start_date: todayInTunis(),
      end_date: '',

      total_amount: 0,
      first_payment: 0,

      payment_method: 'Espèces',
      account_id: this.accounts()[0]?.id ?? ''

    });
  }

  // RENOUVELLEMENT
  openRenewal(entry: AdminEnrollment): void {

    this.editing.set(null);
    this.renewalFrom.set(entry);

    this.creationRequestId.set(crypto.randomUUID());
    this.formOpen.set(true);

    const start = todayInTunis();

    const plan = this.plans().find(
      (value) => value.id === entry.plan_id
    );

    this.form.reset({

      parent_name: entry.parent_name,
      child_name: entry.child_name,
      phone: entry.phone,
      address: entry.address ?? '',

      child_age:
        entry.child_age === null
          ? ''
          : String(entry.child_age),

      plan_id: entry.plan_id,

      enrollment_date: start,
      start_date: start,

      end_date: plan
        ? calculateEndDate(start, plan.duration_months)
        : '',

      total_amount: plan?.price ?? 0,
      first_payment: 0,

      payment_method: entry.payment_method ?? 'Espèces',

      account_id: this.accounts()[0]?.id ?? ''

    });
  }

  // MODIFICATION
  editEntry(entry: AdminEnrollment): void {

    this.editing.set(entry);
    this.renewalFrom.set(null);

    this.formOpen.set(true);

    this.form.reset({

      parent_name: entry.parent_name,
      child_name: entry.child_name,
      phone: entry.phone,
      address: entry.address ?? '',

      child_age:
        entry.child_age === null
          ? ''
          : String(entry.child_age),

      plan_id: entry.plan_id,

      enrollment_date: entry.enrollment_date,
      start_date: entry.start_date,
      end_date: entry.end_date,

      total_amount: entry.total_amount,
      first_payment: 0,

      payment_method: entry.payment_method ?? 'Espèces',

      account_id: this.accounts()[0]?.id ?? ''

    });
  }

  // CALCUL DATE DE FIN
  updateEndDateFromPlan(): void {

    const plan = this.plans().find(
      (value) => value.id === this.form.controls.plan_id.value
    );

    if (
      plan &&
      this.form.controls.start_date.value
    ) {

      this.form.controls.end_date.setValue(
        calculateEndDate(
          this.form.controls.start_date.value,
          plan.duration_months
        )
      );
    }

    if (
      plan &&
      !this.editing() &&
      !this.renewalFrom()
    ) {

      this.form.controls.total_amount.setValue(plan.price);

    }
  }

  updateEndDateFromStart(): void {
    this.updateEndDateFromPlan();
  }

  // ENREGISTREMENT
  async save(): Promise<void> {

    if (this.form.invalid || this.saving()) {

      this.form.markAllAsTouched();
      return;

    }

    const value = this.form.getRawValue();

    if (value.first_payment > value.total_amount) {

      this.error.set(
        'Le premier versement dépasse le montant total.'
      );

      return;
    }

    if (
      value.first_payment > 0 &&
      !value.account_id
    ) {

      this.error.set(
        'Choisissez le compte qui reçoit le versement.'
      );

      return;
    }

    this.saving.set(true);
    this.error.set('');
    this.notice.set('');

    try {

      const edit = this.editing();

      if (edit) {

        await this.operations.updateEnrollment(edit.id, {

          parent_name: value.parent_name,
          child_name: value.child_name,
          phone: value.phone,

          address: value.address || null,

          child_age: value.child_age
            ? Number(value.child_age)
            : null,

          plan_id: value.plan_id,

          enrollment_date: value.enrollment_date,
          start_date: value.start_date,
          end_date: value.end_date,

          total_amount: Number(value.total_amount),

          payment_method: value.payment_method

        });

        this.notice.set(
          'Inscription modifiée. Les versements existants restent inchangés.'
        );

      } else {

        const result = await this.operations.createEnrollment({

          parentName: value.parent_name,
          childName: value.child_name,
          phone: value.phone,
          address: value.address,

          childAge: value.child_age
            ? Number(value.child_age)
            : null,

          planId: value.plan_id,

          enrollmentDate: value.enrollment_date,
          startDate: value.start_date,
          endDate: value.end_date,

          totalAmount: Number(value.total_amount),
          firstPayment: Number(value.first_payment),

          paymentMethod: value.payment_method,

          accountId:
            value.first_payment > 0
              ? value.account_id
              : null,

          renewedFromId: this.renewalFrom()?.id ?? null,

          requestId: this.creationRequestId()

        });

        this.notice.set(
          `${this.renewalFrom() ? 'Renouvellement' : 'Inscription'} ${result.enrollment_number} enregistré.`
        );

        if (result.payment_id && result.receipt_id) {

          try {

            const receipt =
              await this.operations.getReceiptByPayment(
                result.payment_id
              );

            await this.receiptPdf.download(receipt);

          } catch (error) {

            this.notice.set(
              `${this.notice()} Le reçu est enregistré, mais son téléchargement a échoué : ${this.errorMessage(error)}`
            );

          }
        }
      }

      this.formOpen.set(false);
      this.editing.set(null);
      this.renewalFrom.set(null);
      this.creationRequestId.set('');

      await this.load();

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);

    }
  }

  // AFFICHER HISTORIQUE
  async showHistory(entry: AdminEnrollment): Promise<void> {

    this.historyEnrollment.set(entry);
    this.error.set('');

    try {

      const [
        payments,
        receipts
      ] = await Promise.all([

        this.operations.getPayments(entry.id),
        this.operations.getReceipts(entry.id)

      ]);

      this.payments.set(payments);
      this.receipts.set(receipts);

    } catch (error) {

      this.error.set(this.errorMessage(error));

    }
  }

  // TÉLÉCHARGER REÇU
  async downloadReceipt(
    row: Record<string, unknown>
  ): Promise<void> {

    try {

      const receipt =
        await this.operations.getReceiptByPayment(
          String(row['payment_id'])
        );

      await this.receiptPdf.download(receipt);

    } catch (error) {

      this.error.set(this.errorMessage(error));

    }
  }

  // ACTIONS DU TABLEAU
  handleAction(event: {
    actionId: string;
    row: Record<string, unknown>;
  }): void {

    const entry = event.row as AdminEnrollment;

    if (event.actionId === 'edit') {
      this.editEntry(entry);
    }

    if (event.actionId === 'renew') {
      this.openRenewal(entry);
    }

    if (event.actionId === 'history') {
      void this.showHistory(entry);
    }
  }

  // FERMER LES FENÊTRES
  closeDialog(): void {

    this.formOpen.set(false);
    this.editing.set(null);
    this.renewalFrom.set(null);
    this.creationRequestId.set('');

    this.historyEnrollment.set(null);
    this.error.set('');

  }

  // GESTION DES ERREURS
  private errorMessage(error: unknown): string {

    return error instanceof Error
      ? error.message
      : 'Erreur Supabase. Vérifiez vos permissions puis réessayez.';

  }
}
