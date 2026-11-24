
import { Component, computed, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';

import {
  AdminCall,
  AdminOperationsService,
  CallStatus
} from '../../admin/admin-operations.service';

import { PermissionDirective } from '../../auth/permission.directive';

import {
  dateKeyInTunis,
  shiftDate,
  timeInTunis,
  todayInTunis
} from '../../admin/admin-date.utils';

import { AppointmentSlotPickerComponent } from '../appointment-slot-picker/appointment-slot-picker.component';

import {
  DataTableComponent,
  TableAction,
  TableColumn
} from '../data-table/data-table.component';

@Component({
  selector: 'app-admin-calls',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DataTableComponent,
    LucideAngularModule,
    DatePipe,
    AppointmentSlotPickerComponent,
    PermissionDirective
  ],
  templateUrl: './admin-calls.component.html',
  styleUrl: './admin-calls.component.css'
})
export class AdminCallsComponent implements OnInit {

  readonly calls = signal<AdminCall[]>([]);
  readonly statuses = signal<CallStatus[]>([]);

  readonly loading = signal(true);
  readonly saving = signal(false);

  readonly error = signal('');
  readonly notice = signal('');

  readonly search = signal('');
  readonly statusFilter = signal('');
  readonly sourceFilter = signal('');

  readonly appointmentDay = signal(todayInTunis());

  readonly newCallOpen = signal(false);
  readonly editing = signal<AdminCall | null>(null);

  readonly selectedAppointmentAt = signal<string | null>(null);

  readonly callForm;
  readonly statusForm;

  readonly actions: TableAction[] = [
    {
      id: 'status',
      label: 'Statut / RDV',
      requiredAction: 'update'
    },
    {
      id: 'delete',
      label: 'Supprimer',
      requiredAction: 'delete'
    }
  ];

  readonly columns: TableColumn[] = [
    { key: 'parent_name', label: 'Parent' },
    { key: 'phone', label: 'Téléphone' },
    { key: 'child_name', label: 'Enfant' },
    { key: 'child_age', label: 'Âge' },
    { key: 'interest', label: 'Centre d’intérêt' },
    { key: 'source', label: 'Source' },

    {
      key: 'status',
      label: 'Statut',
      value: (row) =>
        (row['call_status'] as AdminCall['call_status'])?.label
        ?? 'Pas encore appelé'
    },

    {
      key: 'appointment',
      label: 'Rendez-vous',
      value: (row) =>
        row['appointment_at']
          ? `${dateKeyInTunis(String(row['appointment_at']))} · ${timeInTunis(String(row['appointment_at']))}`
          : '—'
    },

    { key: 'remarks', label: 'Remarques' }
  ];

  readonly filteredRows = computed(() => {

    const search = this.search()
      .trim()
      .toLocaleLowerCase('fr');

    const sourceFilter = this.sourceFilter()
      .trim()
      .toLocaleLowerCase('fr');

    const statusFilter = this.statusFilter();

    return this.calls().filter((call) => {

      const matchesSearch =
        !search ||
        [
          call.parent_name,
          call.phone,
          call.child_name,
          call.interest,
          call.source
        ].some((value) =>
          String(value ?? '')
            .toLocaleLowerCase('fr')
            .includes(search)
        );

      const matchesStatus =
        !statusFilter ||
        call.status_key === statusFilter;

      const matchesSource =
        !sourceFilter ||
        String(call.source ?? '')
          .toLocaleLowerCase('fr')
          .includes(sourceFilter);

      return matchesSearch && matchesStatus && matchesSource;

    }) as Record<string, unknown>[];
  });

  readonly appointmentsForDay = computed(() =>
    this.calls()
      .filter((call) =>
        call.status_key === 'appointment_set' &&
        call.appointment_at &&
        dateKeyInTunis(call.appointment_at) === this.appointmentDay()
      )
      .sort((a, b) =>
        String(a.appointment_at).localeCompare(String(b.appointment_at))
      )
  );

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly operations: AdminOperationsService
  ) {

   this.callForm = this.formBuilder.nonNullable.group({

  parent_name: [''],
  phone: ['', Validators.required],
  child_name: [''],

  child_age: [''],
  interest: [''],
  source: [''],
  remarks: ['']

});

    this.statusForm = this.formBuilder.nonNullable.group({
      status_key: ['not_called', Validators.required]
    });
  }

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {

    this.loading.set(true);
    this.error.set('');

    try {

      const [calls, statuses] = await Promise.all([
        this.operations.getCalls(),
        this.operations.getCallStatuses()
      ]);

      this.calls.set(calls);
      this.statuses.set(statuses);

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.loading.set(false);

    }
  }

  async addCall(): Promise<void> {

    if (this.callForm.invalid || this.saving()) {
      this.callForm.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set('');
    this.notice.set('');

    try {

      const value = this.callForm.getRawValue();

      await this.operations.addCall({

        ...value,

        child_age: value.child_age
          ? Number(value.child_age)
          : null,

        interest: value.interest || null,
        source: value.source.trim(),
        remarks: value.remarks || null

      });

      this.callForm.reset({
        parent_name: '',
        phone: '',
        child_name: '',
        child_age: '',
        interest: '',
        source: '',
        remarks: ''
      });

      this.newCallOpen.set(false);

      this.notice.set(
        'Appel ajouté avec le statut « Pas encore appelé ».'
      );

      await this.load();

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);

    }
  }

  handleAction(event: {
    actionId: string;
    row: Record<string, unknown>;
  }): void {

    const call = event.row as AdminCall;

    if (event.actionId === 'status') {

      this.editing.set(call);

      this.statusForm.reset({
        status_key: call.status_key
      });

      this.selectedAppointmentAt.set(call.appointment_at);

    } else if (event.actionId === 'delete') {

      void this.remove(call);

    }
  }

  async saveStatus(): Promise<void> {

    const call = this.editing();

    if (!call || this.statusForm.invalid || this.saving()) {
      return;
    }

    const value = this.statusForm.getRawValue();

    if (
      value.status_key === 'appointment_set' &&
      !this.selectedAppointmentAt()
    ) {
      this.error.set(
        'Choisissez une date et un créneau disponibles.'
      );
      return;
    }

    this.saving.set(true);
    this.error.set('');
    this.notice.set('');

    try {

      await this.operations.updateCall(call.id, {

        status_key: value.status_key,

        ...(value.status_key === 'appointment_set'
          ? {
              appointment_at: this.selectedAppointmentAt()!
            }
          : {})

      });

      this.editing.set(null);

      this.notice.set(
        value.status_key === 'appointment_set'
          ? 'Rendez-vous planifié; l’entretien associé est créé ou mis à jour automatiquement.'
          : 'Statut modifié.'
      );

      await this.load();

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);

    }
  }

  onStatusChanged(): void {

    if (
      this.statusForm.controls.status_key.value !== 'appointment_set'
    ) {
      this.selectedAppointmentAt.set(null);
    }
  }

  async remove(call: AdminCall): Promise<void> {

    if (
      !window.confirm(
        `Supprimer l’appel de ${call.parent_name} ?`
      )
    ) {
      return;
    }

    this.error.set('');
    this.notice.set('');

    try {

      await this.operations.deleteCall(call.id);

      this.notice.set(
        'Appel supprimé et action inscrite au journal d’audit.'
      );

      await this.load();

    } catch (error) {

      this.error.set(this.errorMessage(error));

    }
  }

  shiftAppointmentDay(amount: number): void {
    this.appointmentDay.set(
      shiftDate(this.appointmentDay(), amount)
    );
  }

  cancelEdit(): void {

    this.editing.set(null);
    this.selectedAppointmentAt.set(null);
    this.error.set('');

  }

  private errorMessage(error: unknown): string {

    return error instanceof Error
      ? error.message
      : 'Erreur Supabase. Vérifiez vos permissions puis réessayez.';
  }
}
