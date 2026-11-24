import { Component, EventEmitter, Input, OnChanges, Output, signal } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { AdminOperationsService, AppointmentScheduleSettings, AvailableInterviewSlot } from '../../admin/admin-operations.service';
import { getAppointmentDayState, getAppointmentMonthCells } from '../../admin/appointment-calendar.utils';
import { dateKeyInTunis, todayInTunis } from '../../admin/admin-date.utils';

@Component({
  selector: 'app-appointment-slot-picker',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './appointment-slot-picker.component.html',
  styleUrl: './appointment-slot-picker.component.css'
})
export class AppointmentSlotPickerComponent implements OnChanges {
  @Input() callId: string | null = null;
  @Input() ignoreInterviewId: string | null = null;
  @Input() currentAppointmentAt: string | null = null;
  @Output() slotSelected = new EventEmitter<string | null>();

  readonly loading = signal(true);
  readonly error = signal('');
  readonly settings = signal<AppointmentScheduleSettings | null>(null);
  readonly availableSlots = signal<AvailableInterviewSlot[]>([]);
  readonly selectedDate = signal('');
  readonly selectedAppointmentAt = signal<string | null>(null);
  readonly month = signal(`${todayInTunis().slice(0, 7)}-01`);
  readonly weekdayLabels = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
  readonly today = todayInTunis();
  readonly monthCells = signal(getAppointmentMonthCells(this.month().slice(0, 7)));

  constructor(private readonly operations: AdminOperationsService) {}

  async ngOnChanges(): Promise<void> {
    this.selectedAppointmentAt.set(this.currentAppointmentAt);
    if (this.currentAppointmentAt) {
      const currentDate = dateKeyInTunis(this.currentAppointmentAt);
      this.selectedDate.set(currentDate);
      this.month.set(`${currentDate.slice(0, 7)}-01`);
    }
    await this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    this.monthCells.set(getAppointmentMonthCells(this.month().slice(0, 7)));
    try {
      const [settings, available] = await Promise.all([
        this.operations.getAppointmentScheduleSettings(),
        this.operations.getAvailableInterviewSlots(this.month(), this.ignoreInterviewId, this.callId)
      ]);
      this.settings.set(settings);
      this.availableSlots.set(available);
    } catch (error) {
      this.availableSlots.set([]);
      this.error.set(this.formatError(error));
    } finally {
      this.loading.set(false);
    }
  }

  async changeMonth(offset: number): Promise<void> {
    const [year, month] = this.month().slice(0, 7).split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1 + offset, 1));
    this.month.set(`${date.toISOString().slice(0, 7)}-01`);
    this.selectedDate.set('');
    this.selectedAppointmentAt.set(null);
    this.slotSelected.emit(null);
    await this.load();
  }

  dayState(date: string): string {
    return getAppointmentDayState(
      date,
      this.settings()?.weekdays ?? [],
      this.availableSlots().some((slot) => slot.appointment_date === date),
      this.today
    );
  }

  selectDate(date: string): void {
    if (this.dayState(date) !== 'available') return;
    this.selectedDate.set(date);
    this.selectedAppointmentAt.set(null);
    this.slotSelected.emit(null);
  }

  slotsForSelectedDate(): AvailableInterviewSlot[] {
    return this.availableSlots().filter((slot) => slot.appointment_date === this.selectedDate());
  }

  selectSlot(slot: AvailableInterviewSlot): void {
    this.selectedAppointmentAt.set(slot.appointment_at);
    this.slotSelected.emit(slot.appointment_at);
  }

  isSelected(slot: AvailableInterviewSlot): boolean {
    return this.selectedAppointmentAt() === slot.appointment_at;
  }

  monthLabel(): string {
    return new Intl.DateTimeFormat('fr-FR', { timeZone: 'Africa/Tunis', month: 'long', year: 'numeric' })
      .format(new Date(`${this.month()}T12:00:00Z`));
  }

  private formatError(error: unknown): string {
    if (error && typeof error === 'object') {
      const details = error as { code?: unknown; message?: unknown; details?: unknown; hint?: unknown };
      if (details.code === 'PGRST202') {
        return 'Le RPC get_available_interview_slots est introuvable. Exécutez la migration 202610280005_interview_appointments.sql dans Supabase, puis rechargez le cache de schéma PostgREST.';
      }
      if (details.code === '42501') {
        return 'Accès refusé par les permissions Supabase. Vérifiez les droits calls:update ou interviews:create/update de votre profil.';
      }
      if (typeof details.message === 'string') {
        const extra = [details.details, details.hint].filter((value): value is string => typeof value === 'string' && value.length > 0);
        return extra.length ? `${details.message} ${extra.join(' ')}` : details.message;
      }
    }
    return error instanceof Error ? error.message : 'Impossible de charger les créneaux disponibles.';
  }
}