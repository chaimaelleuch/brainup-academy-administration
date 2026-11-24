import { Component, computed, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { AdminBooking, AdminOperationsService } from '../../admin/admin-operations.service';
import { formatDateInTunis } from '../../admin/admin-date.utils';
import { DataTableComponent, TableAction, TableColumn } from '../data-table/data-table.component';

@Component({
  selector: 'app-admin-bookings',
  standalone: true,
  imports: [ReactiveFormsModule, DataTableComponent, LucideAngularModule],
  templateUrl: './admin-bookings.component.html',
  styleUrl: './admin-bookings.component.css'
})
export class AdminBookingsComponent implements OnInit {
  readonly bookings = signal<AdminBooking[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  readonly search = signal('');
  readonly ageFilter = signal('');
  readonly moduleFilter = signal('');
  readonly dateFilter = signal('');
  readonly editing = signal<AdminBooking | null>(null);
  readonly editForm;
  readonly actions: TableAction[] = [{ id: 'edit', label: 'Modifier', requiredAction: 'update' }, { id: 'delete', label: 'Supprimer', requiredAction: 'delete' }];
  readonly columns: TableColumn[] = [
    {
  key: 'is_present',
  label: 'Présence'
},
    { key: 'reservation_number', label: 'Réservation' },
    { key: 'child_name', label: 'Enfant' },
    { key: 'parent_name', label: 'Parent' },
    { key: 'parent_phone', label: 'Téléphone' },
    { key: 'age_group', label: 'Tranche', value: (row) => (row['slot'] as AdminBooking['slot'])?.age_group ?? '—' },
    { key: 'module_name', label: 'Module', value: (row) => (row['module'] as AdminBooking['module'])?.name ?? '—' },
    { key: 'session_date', label: 'Date', value: (row) => formatDateInTunis(String(row['session_date'])) },
    { key: 'time', label: 'Horaire', value: (row) => { const slot = row['slot'] as AdminBooking['slot']; return slot ? `${slot.starts_at.slice(0, 5)} – ${slot.ends_at.slice(0, 5)}` : '—'; } },
    { key: 'occupied', label: 'Places', value: (row) => `${row['occupied']}/${(row['slot'] as AdminBooking['slot'])?.capacity ?? '—'}` },
    { key: 'remaining', label: 'Restantes' },
    { key: 'remarks', label: 'Remarques' }
  ];
  readonly moduleNames = computed(() => [...new Set(this.bookings().map((booking) => booking.module?.name).filter((name): name is string => Boolean(name)))].sort());
  readonly filteredRows = computed(() => {
    const search = this.search().trim().toLocaleLowerCase('fr');
    return this.bookings().filter((booking) => {
      const matchesSearch = !search || [booking.reservation_number, booking.child_name, booking.parent_name, booking.parent_phone, booking.module?.name]
        .some((value) => String(value ?? '').toLocaleLowerCase('fr').includes(search));
      return matchesSearch
        && (!this.ageFilter() || booking.slot?.age_group === this.ageFilter())
        && (!this.moduleFilter() || booking.module?.name === this.moduleFilter())
        && (!this.dateFilter() || booking.session_date === this.dateFilter());
    }) as Record<string, unknown>[];
  });

  constructor(private readonly formBuilder: FormBuilder, private readonly operations: AdminOperationsService) {
    this.editForm = this.formBuilder.nonNullable.group({
      child_name: ['', [Validators.required, Validators.maxLength(120)]],
      parent_name: ['', [Validators.required, Validators.maxLength(120)]],
      parent_phone: ['', [Validators.required, Validators.maxLength(40)]],
      remarks: ['', Validators.maxLength(1000)]
    });
  }

  async ngOnInit(): Promise<void> { await this.load(); }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try { this.bookings.set(await this.operations.getBookings()); }
    catch (error) { this.error.set(this.errorMessage(error)); }
    finally { this.loading.set(false); }
  }
async updatePresence(event: {
  row: Record<string, unknown>;
  checked: boolean;
}): Promise<void> {
  const booking = event.row as AdminBooking;
  const previousValue = booking.is_present;

  // Mise à jour immédiate de l'affichage
  this.bookings.update(bookings =>
    bookings.map(item =>
      item.id === booking.id
        ? { ...item, is_present: event.checked }
        : item
    )
  );

  this.error.set('');
  this.notice.set('');

  try {
    await this.operations.updateBookingPresence(
      booking.id,
      event.checked
    );

    this.notice.set(
      event.checked
        ? `Présence de ${booking.child_name} confirmée.`
        : `Présence de ${booking.child_name} décochée.`
    );
  } catch (error) {
    // Rétablir l'ancienne valeur si Supabase refuse l'enregistrement
    this.bookings.update(bookings =>
      bookings.map(item =>
        item.id === booking.id
          ? { ...item, is_present: previousValue }
          : item
      )
    );

    this.error.set(
      `Impossible d'enregistrer la présence : ${this.errorMessage(error)}`
    );
  }
}
  handleAction(event: { actionId: string; row: Record<string, unknown> }): void {
    const booking = event.row as AdminBooking;
    if (event.actionId === 'edit') {
      this.editing.set(booking);
      this.editForm.reset({ child_name: booking.child_name, parent_name: booking.parent_name, parent_phone: booking.parent_phone, remarks: booking.remarks ?? '' });
    } else if (event.actionId === 'delete') {
      void this.remove(booking);
    }
  }

  async saveEdit(): Promise<void> {
    const booking = this.editing();
    if (!booking || this.editForm.invalid || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    this.notice.set('');
    try {
      await this.operations.updateBooking(booking.id, this.editForm.getRawValue());
      this.editing.set(null);
      this.notice.set('Réservation modifiée. La modification est inscrite au journal d’audit.');
      await this.load();
    } catch (error) { this.error.set(this.errorMessage(error)); }
    finally { this.saving.set(false); }
  }

  cancelEdit(): void { this.editing.set(null); this.error.set(''); }

  private async remove(booking: AdminBooking): Promise<void> {
    if (!window.confirm(`Supprimer la réservation ${booking.reservation_number} de ${booking.child_name} ? Cette action sera journalisée et libérera la place.`)) return;
    this.error.set('');
    this.notice.set('');
    try {
      await this.operations.deleteBooking(booking.id);
      this.notice.set('Réservation supprimée et action inscrite au journal d’audit.');
      await this.load();
    } catch (error) { this.error.set(this.errorMessage(error)); }
  }

  private errorMessage(error: unknown): string { return error instanceof Error ? error.message : 'Erreur Supabase. Vérifiez vos permissions puis réessayez.'; }
}