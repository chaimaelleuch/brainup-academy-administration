
import { Component, computed, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import {
  AdminModule,
  AdminOperationsService,
  AdminScheduleData,
  AdminSlot
} from '../../admin/admin-operations.service';

import { PermissionDirective } from '../../auth/permission.directive';

import {
  WEEKDAYS,
  formatDateInTunis
} from '../../admin/admin-date.utils';

import {
  DataTableComponent,
  TableAction,
  TableColumn
} from '../data-table/data-table.component';

@Component({
  selector: 'app-admin-schedule',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DataTableComponent,
    PermissionDirective
  ],
  templateUrl: './admin-schedule.component.html',
  styleUrl: './admin-schedule.component.css'
})
export class AdminScheduleComponent implements OnInit {

  // ==========================================
  // JOURS
  // ==========================================

  readonly weekdays = WEEKDAYS;

  readonly moduleDays = [
    { value: 0, label: 'Dimanche' },
    { value: 1, label: 'Lundi' },
    { value: 2, label: 'Mardi' },
    { value: 3, label: 'Mercredi' },
    { value: 4, label: 'Jeudi' },
    { value: 5, label: 'Vendredi' },
    { value: 6, label: 'Samedi' }
  ];

  // Tous les jours sont disponibles pour créer des créneaux.
  readonly scheduleDays = this.moduleDays;

  // ==========================================
  // DONNÉES ET ÉTATS
  // ==========================================

  readonly data = signal<AdminScheduleData>({
    modules: [],
    slots: [],
    slotModules: [],
    blockedDates: [],
    blockedModuleDates: []
  });

  readonly loading = signal(true);
  readonly saving = signal(false);

  readonly error = signal('');
  readonly notice = signal('');

  // Créneau actuellement modifié
  readonly editing = signal<AdminSlot | null>(null);

  // Module actuellement modifié
  readonly editingModule = signal<AdminModule | null>(null);

  // ==========================================
  // FORMULAIRES
  // ==========================================

  readonly slotForm;
  readonly blockedDateForm;
  readonly blockedModuleForm;
  readonly moduleForm;
  readonly newSlotForm;

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly operations: AdminOperationsService
  ) {

    // ========================================
    // MODIFICATION D'UN CRÉNEAU
    // ========================================

    this.slotForm = this.formBuilder.nonNullable.group({
      starts_at: ['', Validators.required],

      ends_at: ['', Validators.required],

      capacity: [
        20,
        [
          Validators.required,
          Validators.min(1),
          Validators.max(500)
        ]
      ]
    });

    // ========================================
    // BLOCAGE D'UNE JOURNÉE
    // ========================================

    this.blockedDateForm = this.formBuilder.nonNullable.group({
      blocked_date: ['', Validators.required],
      reason: ['']
    });

    // ========================================
    // BLOCAGE D'UN MODULE
    // ========================================

    this.blockedModuleForm = this.formBuilder.nonNullable.group({
      blocked_date: ['', Validators.required],
      module_id: ['', Validators.required],
      reason: ['']
    });

    // ========================================
    // AJOUT / MODIFICATION D'UN MODULE
    // ========================================

    this.moduleForm = this.formBuilder.nonNullable.group({

      name: [
        '',
        [
          Validators.required,
          Validators.maxLength(100)
        ]
      ],

      weekday: [
        3,
        [
          Validators.required,
          Validators.min(0),
          Validators.max(6)
        ]
      ]

    });

    // ========================================
    // CRÉATION D'UN NOUVEAU CRÉNEAU
    // ========================================

    this.newSlotForm = this.formBuilder.nonNullable.group({

      weekday: [
        1,
        Validators.required
      ],

      age_group: [
        'Enfant' as AdminSlot['age_group'],
        Validators.required
      ],

      starts_at: [
        '17:00',
        Validators.required
      ],

      ends_at: [
        '18:30',
        Validators.required
      ],

      capacity: [
        20,
        [
          Validators.required,
          Validators.min(1),
          Validators.max(500)
        ]
      ]

    });

  }

  // ==========================================
  // MODULES ACTIFS
  // ==========================================

  readonly activeModules = computed(() =>
    this.data().modules.filter(module => module.is_active)
  );

  // ==========================================
  // ACTIONS DES TABLEAUX
  // ==========================================

 readonly slotActions: TableAction[] = [
  // {
  //   id: 'edit',
  //   label: 'Modifier',
  //   requiredAction: 'update'
  // },
  {
    id: 'delete',
    label: 'Supprimer',
    requiredAction: 'delete'
  }
];

  readonly blockedActions: TableAction[] = [
    {
      id: 'unblock',
      label: 'Débloquer',
      requiredAction: 'delete'
    }
  ];

  // ==========================================
  // COLONNES DES CRÉNEAUX
  // ==========================================

  readonly slotsColumns: TableColumn[] = [

    {
      key: 'weekday',
      label: 'Jour',
      value: row =>
        WEEKDAYS.get(Number(row['weekday'])) ?? '—'
    },

    {
      key: 'age_group',
      label: 'Tranche'
    },

    {
      key: 'module_names',
      label: 'Modules',
      value: row =>
        row['module_names'] as string || '—'
    },

    {
      key: 'hours',
      label: 'Horaire',
      value: row =>
        `${String(row['starts_at']).slice(0, 5)} – ${String(row['ends_at']).slice(0, 5)}`
    },

    {
      key: 'capacity',
      label: 'Capacité'
    }

  ];

  // ==========================================
  // COLONNES DES JOURNÉES BLOQUÉES
  // ==========================================

  readonly blockedColumns: TableColumn[] = [

    {
      key: 'blocked_date',
      label: 'Date',
      value: row =>
        formatDateInTunis(
          `${row['blocked_date']}T12:00:00+01:00`
        )
    },

    {
      key: 'reason',
      label: 'Motif'
    }

  ];

  // ==========================================
  // COLONNES DES MODULES BLOQUÉS
  // ==========================================

  readonly blockedModuleColumns: TableColumn[] = [

    {
      key: 'blocked_date',
      label: 'Date',
      value: row =>
        formatDateInTunis(
          `${row['blocked_date']}T12:00:00+01:00`
        )
    },

    {
      key: 'module_name',
      label: 'Module'
    },

    {
      key: 'reason',
      label: 'Motif'
    }

  ];

  // ==========================================
  // DONNÉES DES CRÉNEAUX POUR LE TABLEAU
  // ==========================================

  readonly slotRows = computed(() => {

    const data = this.data();

    return data.slots.map(slot => {

      const moduleIds = data.slotModules
        .filter(link => link.slot_id === slot.id)
        .map(link => link.module_id);

      const moduleNames = data.modules
        .filter(module => moduleIds.includes(module.id))
        .map(module => module.name)
        .join(' · ');

      return {

        ...slot,

        module_names: moduleNames

      } as Record<string, unknown>;

    });

  });

  // ==========================================
  // DONNÉES DES JOURNÉES BLOQUÉES
  // ==========================================

  readonly blockedRows = computed(() =>

    this.data().blockedDates as unknown as Record<string, unknown>[]

  );

  // ==========================================
  // DONNÉES DES MODULES BLOQUÉS
  // ==========================================

  readonly blockedModuleRows = computed(() => {

    const data = this.data();

    return data.blockedModuleDates.map(block => {

      const module = data.modules.find(
        item => item.id === block.module_id
      );

      return {

        ...block,

        module_name: module?.name ?? 'Module supprimé'

      } as Record<string, unknown>;

    });

  });

  // ==========================================
  // INITIALISATION
  // ==========================================

  async ngOnInit(): Promise<void> {

    await this.load();

  }

async handleSlotAction(event: {
  actionId: string;
  row: Record<string, unknown>;
}): Promise<void> {

  // Modifier un créneau
  // if (event.actionId === 'edit') {
  //   this.editSlot(event);
  //   return;
  // }

  // Supprimer un créneau
  if (event.actionId !== 'delete' || this.saving()) return;

  const slot = event.row as unknown as AdminSlot;

  const day = WEEKDAYS.get(Number(slot.weekday)) ?? 'Jour inconnu';

  const confirmed = window.confirm(
    `Voulez-vous vraiment supprimer ce créneau ?\n\n` +
    `Jour : ${day}\n` +
    `Groupe : ${slot.age_group}\n` +
    `Horaire : ${slot.starts_at.slice(0, 5)} – ${slot.ends_at.slice(0, 5)}\n\n` +
    `Cette action est définitive.`
  );

  if (!confirmed) return;

  this.saving.set(true);
  this.error.set('');
  this.notice.set('');

  try {

    await this.operations.deleteSlot(slot.id);

    // Fermer le formulaire si ce créneau était en cours
    // de modification.
    if (this.editing()?.id === slot.id) {
      this.editing.set(null);
    }

    this.notice.set(
      `Le créneau du ${day} (${slot.age_group}) a été supprimé.`
    );

    await this.load();

  } catch (error) {

    this.error.set(this.errorMessage(error));

  } finally {

    this.saving.set(false);

  }
}

  // ==========================================
  // CHARGEMENT DES DONNÉES
  // ==========================================

  async load(): Promise<void> {

    this.loading.set(true);
    this.error.set('');

    try {

      const result = await this.operations.getScheduleData();

      this.data.set(result);

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.loading.set(false);

    }

  }

  // ==========================================
  // GESTION DES MODULES
  // ==========================================

  getModuleWeekday(weekday: number): string {

    return WEEKDAYS.get(weekday) ?? 'Jour inconnu';

  }

  // ==========================================
  // MODIFIER UN MODULE
  // ==========================================

  editModule(module: AdminModule): void {

    this.error.set('');
    this.notice.set('');

    this.editingModule.set(module);

    this.moduleForm.reset({

      name: module.name,

      weekday: module.weekday

    });

  }

  // ==========================================
  // ANNULER LA MODIFICATION D'UN MODULE
  // ==========================================

  cancelModuleEdit(): void {

    this.editingModule.set(null);

    this.moduleForm.reset({

      name: '',
      weekday: 3

    });

    this.error.set('');
    this.notice.set('');

  }

  // ==========================================
  // AJOUTER / MODIFIER UN MODULE
  // ==========================================

  async saveModule(): Promise<void> {

    if (this.moduleForm.invalid || this.saving()) {

      this.moduleForm.markAllAsTouched();

      return;

    }

    const value = this.moduleForm.getRawValue();

    const name = value.name.trim();

    const weekday = Number(value.weekday);

    if (!name) {

      this.error.set(
        'Le nom du module est obligatoire.'
      );

      return;

    }

    if (
      !Number.isInteger(weekday) ||
      weekday < 0 ||
      weekday > 6
    ) {

      this.error.set(
        'Sélectionnez un jour valide.'
      );

      return;

    }

    // Vérifier que le jour possède au moins un créneau.
    const hasSlots = this.data().slots.some(
      slot => Number(slot.weekday) === weekday
    );

    if (!hasSlots) {

      this.error.set(
        'Aucun créneau horaire n’existe pour ce jour. ' +
        'Ajoutez d’abord un créneau dans l’emploi du temps.'
      );

      return;

    }

    this.saving.set(true);
    this.error.set('');
    this.notice.set('');

    const currentModule = this.editingModule();

    try {

      if (currentModule) {

        await this.operations.updateModule(
          currentModule.id,
          name,
          weekday
        );

        this.notice.set(
          `Le module "${name}" a été modifié avec succès.`
        );

      } else {

        await this.operations.createModule(
          name,
          weekday
        );

        this.notice.set(
          `Le module "${name}" a été ajouté avec succès.`
        );

      }

      this.editingModule.set(null);

      this.moduleForm.reset({

        name: '',
        weekday: 3

      });

      await this.load();

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);

    }

  }

  // ==========================================
  // CRÉATION D'UN CRÉNEAU
  // ==========================================

  async createScheduleSlot(): Promise<void> {

    if (this.newSlotForm.invalid || this.saving()) {

      this.newSlotForm.markAllAsTouched();

      return;

    }

    const value = this.newSlotForm.getRawValue();

    if (value.ends_at <= value.starts_at) {

      this.error.set(
        'L’heure de fin doit être postérieure à l’heure de début.'
      );

      return;

    }

    this.saving.set(true);
    this.error.set('');
    this.notice.set('');

    try {

      await this.operations.createScheduleSlot({

        weekday: Number(value.weekday),

        age_group: value.age_group,

        starts_at: value.starts_at,

        ends_at: value.ends_at,

        capacity: Number(value.capacity)

      });

      const dayName = this.scheduleDays.find(
        day => day.value === Number(value.weekday)
      )?.label ?? 'Jour';

      this.notice.set(
        `Créneau ajouté pour ${dayName} (${value.age_group}).`
      );

      // Conserver les valeurs pour faciliter
      // l'ajout de plusieurs créneaux.

      this.newSlotForm.reset({

        weekday: value.weekday,

        age_group: value.age_group,

        starts_at: value.starts_at,

        ends_at: value.ends_at,

        capacity: value.capacity

      });

      await this.load();

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);

    }

  }

  // ==========================================
  // SUPPRIMER UN MODULE
  // ==========================================

  async deleteModule(module: AdminModule): Promise<void> {

    if (this.saving()) return;

    const confirmed = window.confirm(

      `Voulez-vous vraiment supprimer le module "${module.name}" ?\n\n` +

      `Cette action supprimera également ses associations avec les créneaux.`

    );

    if (!confirmed) return;

    this.saving.set(true);
    this.error.set('');
    this.notice.set('');

    try {

      await this.operations.deleteModule(module.id);

      if (this.editingModule()?.id === module.id) {

        this.editingModule.set(null);

        this.moduleForm.reset({

          name: '',
          weekday: 3

        });

      }

      this.notice.set(
        `Le module "${module.name}" a été supprimé avec succès.`
      );

      await this.load();

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);

    }

  }

  // ==========================================
  // MODIFIER UN CRÉNEAU
  // ==========================================

  editSlot(event: {

    actionId: string;

    row: Record<string, unknown>;

  }): void {

    if (event.actionId !== 'edit') return;

    const slot = event.row as unknown as AdminSlot;

    this.editing.set(slot);

    this.slotForm.reset({

      starts_at: slot.starts_at.slice(0, 5),

      ends_at: slot.ends_at.slice(0, 5),

      capacity: slot.capacity

    });

  }

  // ==========================================
  // ENREGISTRER UN CRÉNEAU
  // ==========================================

  async saveSlot(): Promise<void> {

    const slot = this.editing();

    if (!slot || this.slotForm.invalid || this.saving()) return;

    const value = this.slotForm.getRawValue();

    if (value.ends_at <= value.starts_at) {

      this.error.set(
        'L’heure de fin doit être postérieure à l’heure de début.'
      );

      return;

    }

    this.saving.set(true);
    this.error.set('');
    this.notice.set('');

    try {

      await this.operations.updateSlot(slot.id, {

        starts_at: value.starts_at,

        ends_at: value.ends_at,

        capacity: Number(value.capacity)

      });

      this.editing.set(null);

      this.notice.set(
        'Créneau mis à jour. La capacité ne peut pas descendre sous les réservations existantes.'
      );

      await this.load();

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);

    }

  }

  // ==========================================
  // ANNULER LA MODIFICATION D'UN CRÉNEAU
  // ==========================================

  cancelEdit(): void {

    this.editing.set(null);

    this.error.set('');

  }

  // ==========================================
  // BLOQUER UNE JOURNÉE
  // ==========================================

  async blockDate(): Promise<void> {

    if (this.blockedDateForm.invalid || this.saving()) return;

    this.saving.set(true);
    this.error.set('');
    this.notice.set('');

    try {

      const value = this.blockedDateForm.getRawValue();

      await this.operations.blockDate(
        value.blocked_date,
        value.reason
      );

      this.blockedDateForm.reset({

        blocked_date: '',
        reason: ''

      });

      this.notice.set(
        'Journée bloquée. Aucun module ne sera proposé à cette date.'
      );

      await this.load();

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);

    }

  }

  // ==========================================
  // BLOQUER UN MODULE À UNE DATE
  // ==========================================

  async blockModuleDate(): Promise<void> {

    if (this.blockedModuleForm.invalid || this.saving()) return;

    this.saving.set(true);
    this.error.set('');
    this.notice.set('');

    try {

      const value = this.blockedModuleForm.getRawValue();

      await this.operations.blockModuleDate(

        value.module_id,

        value.blocked_date,

        value.reason

      );

      this.blockedModuleForm.reset({

        blocked_date: '',
        module_id: '',
        reason: ''

      });

      this.notice.set(
        'Module bloqué pour cette date. Les autres modules restent disponibles.'
      );

      await this.load();

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);

    }

  }

  // ==========================================
  // DÉBLOQUER UNE JOURNÉE
  // ==========================================

  async handleBlockedDateAction(event: {

    actionId: string;

    row: Record<string, unknown>;

  }): Promise<void> {

    if (event.actionId !== 'unblock' || this.saving()) return;

    const date = String(event.row['blocked_date']);

    if (!window.confirm(`Réouvrir la date ${date} ?`)) return;

    this.saving.set(true);
    this.error.set('');
    this.notice.set('');

    try {

      await this.operations.unblockDate(date);

      this.notice.set('Journée réouverte.');

      await this.load();

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);

    }

  }

  // ==========================================
  // DÉBLOQUER UN MODULE
  // ==========================================

  async handleBlockedModuleAction(event: {

    actionId: string;

    row: Record<string, unknown>;

  }): Promise<void> {

    if (event.actionId !== 'unblock' || this.saving()) return;

    const id = String(event.row['id']);

    const moduleName = String(event.row['module_name']);

    const date = String(event.row['blocked_date']);

    if (!window.confirm(

      `Réouvrir le module ${moduleName} le ${date} ?`

    )) return;

    this.saving.set(true);
    this.error.set('');
    this.notice.set('');

    try {

      await this.operations.unblockModuleDate(id);

      this.notice.set(
        `Le module ${moduleName} est de nouveau disponible à cette date.`
      );

      await this.load();

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);

    }

  }

  // ==========================================
  // GESTION DES ERREURS
  // ==========================================

  private errorMessage(error: unknown): string {

    if (error instanceof Error) {

      return error.message;

    }

    if (
      error &&
      typeof error === 'object' &&
      'message' in error
    ) {

      const details = error as {
        message?: string;
        details?: string;
        hint?: string;
        code?: string;
      };

      return [
        details.message,
        details.details,
        details.hint,
        details.code ? `Code : ${details.code}` : ''
      ].filter(Boolean).join(' | ');

    }

    return 'Erreur Supabase. Vérifiez vos permissions puis réessayez.';

  }

getModulesForSlot(slotId: string): AdminModule[] {
  const data = this.data();

  const moduleIds = data.slotModules
    .filter(link => link.slot_id === slotId)
    .map(link => link.module_id);

  return data.modules.filter(module =>
    moduleIds.includes(module.id)
  );
}

async removeModuleFromSlot(
  slot: AdminSlot,
  module: AdminModule
): Promise<void> {

  if (this.saving()) return;

  const day = this.getModuleWeekday(slot.weekday);
  const start = slot.starts_at.slice(0, 5);
  const end = slot.ends_at.slice(0, 5);

  const confirmed = window.confirm(
    `Supprimer "${module.name}" de ce créneau ?\n\n` +
    `Jour : ${day}\n` +
    `Groupe : ${slot.age_group}\n` +
    `Horaire : ${start} – ${end}\n\n` +
    `Le module restera disponible dans les autres créneaux.`
  );

  if (!confirmed) return;

  this.saving.set(true);
  this.error.set('');
  this.notice.set('');

  try {
    await this.operations.removeModuleFromSlot(
      slot.id,
      module.id
    );

    this.notice.set(
      `${module.name} a été retiré du créneau ${start} – ${end}.`
    );

    await this.load();

  } catch (error) {
    this.error.set(this.errorMessage(error));
  } finally {
    this.saving.set(false);
  }
}

}
