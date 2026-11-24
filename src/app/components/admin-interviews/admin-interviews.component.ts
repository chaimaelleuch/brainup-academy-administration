
import { Component, computed, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { Router } from '@angular/router';
import {
  AdminInterview,
  AdminOperationsService
} from '../../admin/admin-operations.service';

import { PermissionDirective } from '../../auth/permission.directive';

import {
  dateKeyInTunis,
  formatDateInTunis,
  shiftDate,
  timeInTunis,
  todayInTunis
} from '../../admin/admin-date.utils';

import { AppointmentSlotPickerComponent } from '../appointment-slot-picker/appointment-slot-picker.component';

import {
  DataTableComponent,
  TableColumn
} from '../data-table/data-table.component';

type CalendarView = 'day' | 'week' | 'month';

@Component({
  selector: 'app-admin-interviews',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DataTableComponent,
    LucideAngularModule,
    AppointmentSlotPickerComponent,
    PermissionDirective
  ],
  templateUrl: './admin-interviews.component.html',
  styleUrl: './admin-interviews.component.css'
})

export class AdminInterviewsComponent implements OnInit {

  // ==============================
  // DONNÉES
  // ==============================

  readonly interviews = signal<AdminInterview[]>([]);

  readonly loading = signal(true);
  readonly saving = signal(false);

  readonly error = signal('');
  readonly notice = signal('');

  // ==============================
  // CALENDRIER
  // ==============================

  readonly view = signal<CalendarView>('week');

  readonly selectedDate = signal(todayInTunis());

  // ==============================
  // FORMULAIRE
  // ==============================

  readonly formOpen = signal(false);

  readonly editing = signal<AdminInterview | null>(null);

  readonly selectedAppointmentAt = signal<string | null>(null);

  readonly form;

  // ==============================
  // COLONNES DU TABLEAU
  // ==============================

  readonly columns: TableColumn[] = [

    {
      key: 'parent_name',
      label: 'Parent'
    },

    {
      key: 'phone',
      label: 'Téléphone'
    },

    {
      key: 'child_name',
      label: 'Enfant'
    },

    {
      key: 'child_age',
      label: 'Âge'
    },

    {
      key: 'interest',
      label: 'Centre d’intérêt'
    },

    {
      key: 'date',
      label: 'Date',
      value: (row) =>
        formatDateInTunis(String(row['appointment_at']))
    },

    {
      key: 'time',
      label: 'Heure',
      value: (row) =>
        timeInTunis(String(row['appointment_at']))
    },

    {
      key: 'status',
      label: 'Statut'
    },

    {
      key: 'remarks',
      label: 'Remarques',

    }

  ];

  // ==============================
  // ACTIONS
  // ==============================

 readonly actions = [
  {
    id: 'edit',
    label: 'Modifier',
    requiredAction: 'update' as const
  },
  {
    id: 'enroll',
    label: 'Inscrire',
    requiredAction: 'view' as const
  },
  {
    id: 'delete',
    label: 'Supprimer',
    requiredAction: 'delete' as const
  }
];

  // ==============================
  // ENTRETIENS VISIBLES
  // ==============================

  readonly visibleInterviews = computed(() => {

    return this.interviews()

      .filter((interview) => {

        const key = dateKeyInTunis(interview.appointment_at);

        // Vue JOUR
        if (this.view() === 'day') {
          return key === this.selectedDate();
        }

        // Vue MOIS
        if (this.view() === 'month') {
          return key.slice(0, 7) === this.selectedDate().slice(0, 7);
        }

        // Vue SEMAINE
        const date = new Date(`${this.selectedDate()}T12:00:00Z`);

        const mondayOffset = (date.getUTCDay() + 6) % 7;

        const start = shiftDate(
          this.selectedDate(),
          -mondayOffset
        );

        const end = shiftDate(start, 6);

        return key >= start && key <= end;

      })

      .sort((a, b) =>
        a.appointment_at.localeCompare(b.appointment_at)
      ) as Record<string, unknown>[];

  });

  // ==============================
  // TITRE DE LA PÉRIODE
  // ==============================

  readonly rangeLabel = computed(() => {

    // JOUR
    if (this.view() === 'day') {

      return formatDateInTunis(
        `${this.selectedDate()}T12:00:00+01:00`
      );

    }

    // MOIS
    if (this.view() === 'month') {

      return new Intl.DateTimeFormat('fr-FR', {
        timeZone: 'Africa/Tunis',
        month: 'long',
        year: 'numeric'
      }).format(
        new Date(`${this.selectedDate()}T12:00:00+01:00`)
      );

    }

    // SEMAINE
    const date = new Date(`${this.selectedDate()}T12:00:00Z`);

    const mondayOffset = (date.getUTCDay() + 6) % 7;

    const start = shiftDate(
      this.selectedDate(),
      -mondayOffset
    );

    const end = shiftDate(
      this.selectedDate(),
      6 - mondayOffset
    );

    return `${formatDateInTunis(`${start}T12:00:00+01:00`)} – ${formatDateInTunis(`${end}T12:00:00+01:00`)}`;

  });

  // ==============================
  // CONSTRUCTEUR
  // ==============================

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly operations: AdminOperationsService,
      private readonly router: Router

  ) {

    this.form = this.formBuilder.nonNullable.group({

      parent_name: ['', Validators.required],

      phone: ['', Validators.required],

      child_name: ['', Validators.required],

      child_age: [''],

      interest: [''],

      // Statut texte libre
      status: ['A confirmer', Validators.required],

      remarks: ['']

    });

  }

  // ==============================
  // INITIALISATION
  // ==============================

  async ngOnInit(): Promise<void> {

    await this.load();

  }

  // ==============================
  // CHARGEMENT DES ENTRETIENS
  // ==============================

  async load(): Promise<void> {

    this.loading.set(true);

    this.error.set('');

    try {

      // Une seule requête :
      // aucune dépendance à interview_statuses.

      const interviews = await this.operations.getInterviews();

      this.interviews.set(interviews);

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.loading.set(false);

    }

  }

  // ==============================
  // CHANGEMENT DE VUE
  // ==============================

  setView(view: CalendarView): void {

    this.view.set(view);

  }

  // ==============================
  // NAVIGATION CALENDRIER
  // ==============================

  shiftRange(direction: number): void {

    const date = new Date(
      `${this.selectedDate()}T12:00:00Z`
    );

    if (this.view() === 'month') {

      date.setUTCMonth(
        date.getUTCMonth() + direction,
        1
      );

    } else {

      date.setUTCDate(
        date.getUTCDate() +
        direction * (this.view() === 'week' ? 7 : 1)
      );

    }

    this.selectedDate.set(
      date.toISOString().slice(0, 10)
    );

  }

  // ==============================
  // MODIFIER UN ENTRETIEN
  // ==============================

async handleAction(event: {
  actionId: string;
  row: Record<string, unknown>;
}): Promise<void> {

  const interview = event.row as AdminInterview;

  // MODIFIER
  if (event.actionId === 'edit') {

    this.editing.set(interview);
    this.formOpen.set(true);

    this.selectedAppointmentAt.set(interview.appointment_at);

    this.form.reset({
      parent_name: interview.parent_name,
      phone: interview.phone,
      child_name: interview.child_name,
      child_age: interview.child_age === null
        ? ''
        : String(interview.child_age),
      interest: interview.interest ?? '',
      status: interview.status,
      remarks: interview.remarks ?? ''
    });

    return;
  }

  // INSCRIRE
  if (event.actionId === 'enroll') {

    this.router.navigate(['/admin/dashboard/inscriptions'], {
      state: { interviewToEnroll: interview }
    });

    return;
  }

  // SUPPRIMER
  if (event.actionId === 'delete') {

    const confirmed = window.confirm(
      `Voulez-vous vraiment supprimer l'entretien de ${interview.child_name} ?`
    );

    if (!confirmed) return;

    this.error.set('');
    this.notice.set('');

    try {

      await this.operations.deleteInterview(interview.id);

      this.notice.set('Entretien supprimé avec succès.');

      await this.load();

    } catch (error) {

      this.error.set(this.errorMessage(error));

    }

  }

}
  // ==============================
  // NOUVEL ENTRETIEN
  // ==============================

  openNew(): void {

    this.editing.set(null);

    this.selectedAppointmentAt.set(null);

    this.formOpen.set(true);

    this.error.set('');

    this.form.reset({

      parent_name: '',

      phone: '',

      child_name: '',

      child_age: '',

      interest: '',

      status: 'À confirmer',

      remarks: ''

    });

  }

  // ==============================
  // ENREGISTRER
  // ==============================

  async save(): Promise<void> {

    if (this.form.invalid || this.saving()) {

      this.form.markAllAsTouched();

      return;

    }

    if (!this.selectedAppointmentAt()) {

      this.error.set(
        'Choisissez un créneau disponible.'
      );

      return;

    }

    this.saving.set(true);

    this.error.set('');

    this.notice.set('');

    try {

      const value = this.form.getRawValue();

      const payload = {

        parent_name: value.parent_name.trim(),

        phone: value.phone.trim(),

        child_name: value.child_name.trim(),

        child_age: value.child_age
          ? Number(value.child_age)
          : null,

        interest: value.interest.trim() || null,

        appointment_at: this.selectedAppointmentAt()!,

        status: value.status.trim(),

        remarks: value.remarks.trim() || null

      };

      const editing = this.editing();

      if (editing) {

        await this.operations.updateInterview(
          editing.id,
          payload
        );

      } else {

        await this.operations.addInterview(payload);

      }

      this.formOpen.set(false);

      this.editing.set(null);

      this.selectedAppointmentAt.set(null);

      this.notice.set(
        editing
          ? 'Entretien modifié.'
          : 'Entretien ajouté.'
      );

      await this.load();

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);

    }

  }

  // ==============================
  // ANNULER
  // ==============================

  cancelForm(): void {

    this.formOpen.set(false);

    this.editing.set(null);

    this.selectedAppointmentAt.set(null);

    this.error.set('');

  }

  // ==============================
  // GESTION DES ERREURS
  // ==============================

  private errorMessage(error: unknown): string {

    return error instanceof Error
      ? error.message
      : 'Erreur Supabase. Vérifiez vos permissions puis réessayez.';

  }

}
