
import { Component, OnInit, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { PermissionDirective } from '../../auth/permission.directive';
import { AdminProfile, SupabaseAuthService } from '../../auth/supabase-auth.service';
import { hasModulePermission } from '../../auth/permission-check';

import {
  AcademySettings,
  AdminAccount,
  AdminModule,
  AdminOperationsService,
  AdminPlan,
  AppointmentScheduleSettings,
  CallStatus,
  CustomField,
  PaymentMode,
  ReceiptTaxSettings
} from '../../admin/admin-operations.service';

@Component({
  selector: 'app-admin-settings',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DecimalPipe,
    RouterLink,
    PermissionDirective
  ],
  templateUrl: './admin-settings.component.html',
  styleUrl: './admin-settings.component.css'
})
export class AdminSettingsComponent implements OnInit {

  readonly weekdays = [
    { value: 1, label: 'Lun' },
    { value: 2, label: 'Mar' },
    { value: 3, label: 'Mer' },
    { value: 4, label: 'Jeu' },
    { value: 5, label: 'Ven' },
    { value: 6, label: 'Sam' },
    { value: 7, label: 'Dim' }
  ];

  readonly selectedWeekdays = signal<number[]>([1, 2, 3, 4, 5, 6]);

  readonly loading = signal(true);
  readonly canEditSettings = signal(false);
  readonly saving = signal(false);

  readonly error = signal('');
  readonly notice = signal('');

  readonly plans = signal<AdminPlan[]>([]);
  readonly priceDrafts = signal<Record<string, string>>({});

  readonly academy = signal<AcademySettings | null>(null);

  readonly callStatuses = signal<CallStatus[]>([]);
  readonly paymentModes = signal<PaymentMode[]>([]);
  readonly customFields = signal<CustomField[]>([]);

  readonly accounts = signal<(AdminAccount & { is_active: boolean })[]>([]);

  readonly accountDrafts = signal<
    Record<string, {
      name: string;
      account_type: AdminAccount['account_type'];
      opening_balance: string;
    }>
  >({});

  readonly modules = signal<AdminModule[]>([]);

  readonly moduleDays = [
    { value: 0, label: 'Dimanche' },
    { value: 1, label: 'Lundi' },
    { value: 2, label: 'Mardi' },
    { value: 3, label: 'Mercredi' },
    { value: 4, label: 'Jeudi' },
    { value: 5, label: 'Vendredi' },
    { value: 6, label: 'Samedi' }
  ];

  readonly form;
  readonly taxForm;
  readonly academyForm;
  readonly callStatusForm;
  readonly paymentModeForm;
  readonly customFieldForm;
  readonly accountForm;
  readonly moduleForm;

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly operations: AdminOperationsService,
    private readonly auth: SupabaseAuthService
  ) {

    // HORAIRES
    this.form = this.formBuilder.nonNullable.group({
      opensAt: ['09:00', Validators.required],
      closesAt: ['17:00', Validators.required],
      pauseStartsAt: ['13:00', Validators.required],
      pauseEndsAt: ['14:00', Validators.required]
    });

    // MENTIONS FISCALES
    this.taxForm = this.formBuilder.nonNullable.group({
      tax_identifier: [''],
      fiscal_mention: ['']
    });

    // IDENTITÉ BRAINUP
    this.academyForm = this.formBuilder.nonNullable.group({
      name: ['', Validators.required],
      address: [''],
      phone1: [''],
      phone2: [''],
      slogan: ['']
    });

    // STATUTS D'APPELS
    this.callStatusForm = this.formBuilder.nonNullable.group({
      key: ['', Validators.required],
      label: ['', Validators.required]
    });

    // MODES DE PAIEMENT
    this.paymentModeForm = this.formBuilder.nonNullable.group({
      name: ['', Validators.required]
    });

    // COLONNES PERSONNALISÉES
    this.customFieldForm = this.formBuilder.nonNullable.group({
      module_key: ['enrollments', Validators.required],
      field_key: ['', Validators.required],
      label: ['', Validators.required],
      field_type: ['text' as CustomField['field_type'], Validators.required],
      options: [''],
      is_required: [false]
    });

    // COMPTES FINANCIERS
    this.accountForm = this.formBuilder.nonNullable.group({
      name: ['', Validators.required],
      account_type: ['Espèces' as AdminAccount['account_type'], Validators.required],
      opening_balance: [0, [Validators.required, Validators.min(0)]]
    });

    // MODULES
    this.moduleForm = this.formBuilder.nonNullable.group({
      name: ['', Validators.required],
      weekday: [3, Validators.required]
    });
  }

  // =====================================================
  // CHARGEMENT INITIAL
  // =====================================================

  async ngOnInit(): Promise<void> {

    this.loading.set(true);
    this.error.set('');

    try {

      const [
        settings,
        plans,
        taxSettings,
        academy,
        callStatuses,
        paymentModes,
        customFields,
        accounts,
        profile,
        modules
      ] = await Promise.all([

        this.operations.getAppointmentScheduleSettings(),
        this.operations.getPlans(),
        this.operations.getReceiptTaxSettings(),
        this.operations.getAcademySettings(),

        // Les sources d'appels ne sont plus chargées.
        this.operations.getAllCallStatuses(),

        // Les statuts d'entretiens ne sont plus chargés.
        this.operations.getPaymentModes(false),
        this.operations.getCustomFields(),
        this.operations.getAllFinancialAccounts(),

        this.auth.getProfile(),
        this.operations.getAllModules()
      ]);

      // HORAIRES
      this.form.patchValue({
        opensAt: settings.opensAt,
        closesAt: settings.closesAt,
        pauseStartsAt: settings.pauseStartsAt,
        pauseEndsAt: settings.pauseEndsAt
      });

      this.selectedWeekdays.set(settings.weekdays);

      // FORMULES
      this.plans.set(plans);

      this.priceDrafts.set(
        Object.fromEntries(
          plans.map(plan => [
            plan.id,
            String(plan.price)
          ])
        )
      );

      // MENTIONS FISCALES
      this.taxForm.patchValue(taxSettings);

      // IDENTITÉ
      this.academy.set(academy);

      this.academyForm.patchValue({
        name: academy.name,
        address: academy.address,
        phone1: academy.phones[0] ?? '',
        phone2: academy.phones[1] ?? '',
        slogan: academy.slogan
      });

      // OPTIONS
      this.callStatuses.set(callStatuses);
      this.paymentModes.set(paymentModes);
      this.customFields.set(customFields);
      this.accounts.set(accounts);

      // BROUILLONS DES COMPTES
      this.accountDrafts.set(
        Object.fromEntries(
          accounts.map(account => [
            account.id,
            {
              name: account.name,
              account_type: account.account_type,
              opening_balance: String(account.opening_balance)
            }
          ])
        )
      );

      // PERMISSIONS
      this.canEditSettings.set(
        this.hasSettingsUpdate(profile)
      );

      // MODULES
      this.modules.set(modules);

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.loading.set(false);
    }
  }

  // =====================================================
  // JOURS DE RÉCEPTION
  // =====================================================

  toggleWeekday(day: number): void {

    const active = this.selectedWeekdays();

    this.selectedWeekdays.set(
      active.includes(day)
        ? active.filter(value => value !== day)
        : [...active, day].sort((a, b) => a - b)
    );
  }

  // =====================================================
  // ENREGISTRER LES HORAIRES
  // =====================================================

  async save(): Promise<void> {

    if (this.form.invalid || this.saving()) return;

    const value = this.form.getRawValue();

    if (!this.selectedWeekdays().length) {
      this.error.set(
        'Sélectionnez au moins un jour de réception.'
      );
      return;
    }

    if (
      value.opensAt >= value.closesAt ||
      value.pauseStartsAt >= value.pauseEndsAt ||
      value.pauseStartsAt < value.opensAt ||
      value.pauseEndsAt > value.closesAt
    ) {
      this.error.set(
        'Vérifiez que les horaires et la pause se trouvent dans la plage de réception.'
      );
      return;
    }

    this.saving.set(true);
    this.error.set('');
    this.notice.set('');

    try {

      const settings: AppointmentScheduleSettings = {
        ...value,
        weekdays: this.selectedWeekdays(),
        slotMinutes: 30
      };

      await this.operations.saveAppointmentScheduleSettings(settings);

      this.notice.set(
        'Horaires de réception enregistrés. Le calendrier utilisera ces disponibilités.'
      );

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);
    }
  }

  // =====================================================
  // TARIFS DES FORMULES
  // =====================================================

  setPriceDraft(planId: string, value: string): void {

    this.priceDrafts.update(drafts => ({
      ...drafts,
      [planId]: value
    }));
  }

  async savePlanPrice(plan: AdminPlan): Promise<void> {

    const price = Number(this.priceDrafts()[plan.id]);

    if (
      !Number.isFinite(price) ||
      price < 0 ||
      this.saving()
    ) {
      this.error.set(
        'Le tarif doit être un montant positif ou nul.'
      );
      return;
    }

    this.saving.set(true);
    this.error.set('');
    this.notice.set('');

    try {

      await this.operations.updatePlanPrice(plan.id, price);

      this.plans.update(plans =>
        plans.map(item =>
          item.id === plan.id
            ? { ...item, price }
            : item
        )
      );

      this.notice.set(
        `Tarif de la formule « ${plan.name} » enregistré. Les dossiers existants conservent leur montant.`
      );

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);
    }
  }

  // =====================================================
  // MENTIONS FISCALES
  // =====================================================

  async saveTaxSettings(): Promise<void> {

    if (this.taxForm.invalid || this.saving()) return;

    this.saving.set(true);
    this.error.set('');
    this.notice.set('');

    try {

      const settings: ReceiptTaxSettings =
        this.taxForm.getRawValue();

      await this.operations.saveReceiptTaxSettings(settings);

      this.notice.set(
        'Mentions fiscales enregistrées. Elles seront figées sur les prochains reçus.'
      );

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);
    }
  }

  // =====================================================
  // IDENTITÉ DE L'ACADÉMIE
  // =====================================================

  async saveAcademy(): Promise<void> {

    if (this.academyForm.invalid || this.saving()) return;

    this.saving.set(true);
    this.error.set('');
    this.notice.set('');

    try {

      const value = this.academyForm.getRawValue();

      const settings: AcademySettings = {
        name: value.name.trim(),
        address: value.address.trim(),
        phones: [
          value.phone1.trim(),
          value.phone2.trim()
        ].filter(Boolean),
        slogan: value.slogan.trim(),
        currency: 'TND',
        timezone: 'Africa/Tunis',
        dateFormat: 'DD/MM/YYYY'
      };

      await this.operations.saveAcademySettings(settings);

      this.academy.set(settings);

      this.notice.set(
        'Informations de l’académie enregistrées. Les prochains reçus utiliseront ce snapshot.'
      );

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);
    }
  }

  // =====================================================
  // STATUTS D'APPELS
  // =====================================================

  async addCallStatus(): Promise<void> {

    if (this.callStatusForm.invalid || this.saving()) return;

    const value = this.callStatusForm.getRawValue();

    const key = value.key
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '_');

    this.saving.set(true);
    this.error.set('');

    try {

      await this.operations.addCallStatus({
        key,
        label: value.label.trim(),
        sort_order: this.callStatuses().length + 1
      });

      this.callStatusForm.reset({
        key: '',
        label: ''
      });

      await this.reloadOptions();

      this.notice.set('Statut d’appel ajouté.');

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);
    }
  }

  async toggleCallStatus(status: CallStatus): Promise<void> {

    await this.optionAction(() =>
      this.operations.updateCallStatus(
        status.key,
        { is_active: !status.is_active }
      )
    );
  }

  // =====================================================
  // MODES DE PAIEMENT
  // =====================================================

  async addPaymentMode(): Promise<void> {

    if (this.paymentModeForm.invalid || this.saving()) return;

    this.saving.set(true);
    this.error.set('');

    try {

      await this.operations.addPaymentMode(
        this.paymentModeForm.controls.name.value
      );

      this.paymentModeForm.reset({
        name: ''
      });

      await this.reloadOptions();

      this.notice.set('Mode de paiement ajouté.');

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);
    }
  }

  async togglePaymentMode(mode: PaymentMode): Promise<void> {

    await this.optionAction(() =>
      this.operations.setPaymentModeActive(
        mode.name,
        !mode.is_active
      )
    );
  }

  // =====================================================
  // COLONNES PERSONNALISÉES
  // =====================================================

  async addCustomField(): Promise<void> {

    if (this.customFieldForm.invalid || this.saving()) return;

    const value = this.customFieldForm.getRawValue();

    const fieldKey = value.field_key
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '_');

    this.saving.set(true);
    this.error.set('');

    try {

      await this.operations.addCustomField({
        ...value,
        field_key: fieldKey,
        label: value.label.trim(),
        options: value.options
          .split(',')
          .map(option => option.trim())
          .filter(Boolean)
      });

      await this.reloadOptions();

      this.notice.set(
        'Colonne personnalisée enregistrée.'
      );

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);
    }
  }

  async toggleCustomField(field: CustomField): Promise<void> {

    await this.optionAction(() =>
      this.operations.setCustomFieldActive(
        field.id,
        !field.is_active
      )
    );
  }

  // =====================================================
  // COMPTES FINANCIERS
  // =====================================================

  async addAccount(): Promise<void> {

    if (this.accountForm.invalid || this.saving()) return;

    this.saving.set(true);
    this.error.set('');

    try {

      await this.operations.addFinancialAccount(
        this.accountForm.getRawValue()
      );

      this.accountForm.reset({
        name: '',
        account_type: 'Espèces',
        opening_balance: 0
      });

      await this.reloadOptions();

      this.notice.set('Compte financier ajouté.');

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);
    }
  }

  async toggleAccount(
    account: AdminAccount & { is_active: boolean }
  ): Promise<void> {

    await this.optionAction(() =>
      this.operations.updateFinancialAccount(
        account.id,
        { is_active: !account.is_active }
      )
    );
  }

  updateAccountDraft(
    id: string,
    field: 'name' | 'account_type' | 'opening_balance',
    value: string
  ): void {

    this.accountDrafts.update(drafts => ({
      ...drafts,
      [id]: {
        ...drafts[id],
        [field]: value
      }
    }));
  }

  async saveAccount(
    account: AdminAccount & { is_active: boolean }
  ): Promise<void> {

    const draft = this.accountDrafts()[account.id];
    const openingBalance = Number(draft?.opening_balance);

    if (
      !draft?.name.trim() ||
      !Number.isFinite(openingBalance) ||
      openingBalance < 0 ||
      this.saving()
    ) {
      this.error.set(
        'Vérifiez le nom du compte et son solde initial.'
      );
      return;
    }

    this.saving.set(true);
    this.error.set('');

    try {

      await this.operations.updateFinancialAccount(
        account.id,
        {
          name: draft.name.trim(),
          account_type: draft.account_type,
          opening_balance: openingBalance
        }
      );

      await this.reloadOptions();

      this.notice.set('Compte financier modifié.');

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);
    }
  }

  // =====================================================
  // MODULES
  // =====================================================

  async addModule(): Promise<void> {

    if (this.moduleForm.invalid || this.saving()) return;

    this.saving.set(true);
    this.error.set('');

    try {

      const value = this.moduleForm.getRawValue();

      await this.operations.createModule(
        value.name,
        value.weekday
      );

      this.moduleForm.reset({
        name: '',
        weekday: 3
      });

      await this.reloadOptions();

      this.notice.set(
        'Module créé et associé aux créneaux actifs du jour sélectionné.'
      );

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);
    }
  }

  async toggleModule(module: AdminModule): Promise<void> {

    await this.optionAction(() =>
      this.operations.setModuleActive(
        module.id,
        !module.is_active
      )
    );
  }

  // =====================================================
  // ACTIONS COMMUNES
  // =====================================================

  private async optionAction(
    action: () => Promise<void>
  ): Promise<void> {

    if (this.saving()) return;

    this.saving.set(true);
    this.error.set('');

    try {

      await action();

      await this.reloadOptions();

      this.notice.set('Paramètre mis à jour.');

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);
    }
  }

  // =====================================================
  // RECHARGEMENT DES OPTIONS
  // =====================================================

  private async reloadOptions(): Promise<void> {

    const [
      callStatuses,
      paymentModes,
      customFields,
      accounts,
      modules
    ] = await Promise.all([

      this.operations.getAllCallStatuses(),
      this.operations.getPaymentModes(false),
      this.operations.getCustomFields(),
      this.operations.getAllFinancialAccounts(),
      this.operations.getAllModules()
    ]);

    this.callStatuses.set(callStatuses);
    this.paymentModes.set(paymentModes);
    this.customFields.set(customFields);
    this.accounts.set(accounts);
    this.modules.set(modules);

    this.accountDrafts.set(
      Object.fromEntries(
        accounts.map(account => [
          account.id,
          {
            name: account.name,
            account_type: account.account_type,
            opening_balance: String(account.opening_balance)
          }
        ])
      )
    );
  }

  // =====================================================
  // PERMISSIONS
  // =====================================================

  private hasSettingsUpdate(
    profile: AdminProfile | null
  ): boolean {

    return hasModulePermission(
      profile,
      'settings',
      'update'
    );
  }

  // =====================================================
  // GESTION DES ERREURS
  // =====================================================

  private errorMessage(error: unknown): string {

    if (error instanceof Error) {
      return error.message;
    }

    if (error && typeof error === 'object') {

      const supabaseError = error as {
        message?: string;
        details?: string;
        hint?: string;
        code?: string;
      };

      return [
        supabaseError.message,
        supabaseError.details,
        supabaseError.hint,
        supabaseError.code
          ? `Code : ${supabaseError.code}`
          : ''
      ]
        .filter(Boolean)
        .join(' | ');
    }

    return 'Une erreur inconnue est survenue.';
  }
}
