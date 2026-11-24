import { Component, computed, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { AcademyModule, AvailableSlot, PublicAcademyDataService, ReservationResult } from '../../public/public-academy-data.service';

@Component({
  selector: 'app-public-booking',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  templateUrl: './public-booking.component.html',
  styleUrl: './public-booking.component.css'
})
export class PublicBookingComponent implements OnInit {
  readonly steps = ['Âge', 'Module', 'Date', 'Horaire', 'Coordonnées'];
  readonly step = signal(1);
  readonly ageGroup = signal<'Enfant' | 'Adolescent' | null>(null);
  readonly modules = signal<AcademyModule[]>([]);
  readonly modulesLoading = signal(true);
  readonly selectedModule = signal<AcademyModule | null>(null);
  readonly availability = signal<AvailableSlot[]>([]);
  readonly selectedDate = signal('');
  readonly selectedSlot = signal<AvailableSlot | null>(null);
  readonly monthCursor = signal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  readonly loading = signal(false);
  readonly sending = signal(false);
  readonly error = signal('');
  readonly reservation = signal<ReservationResult | null>(null);
  readonly form;
  readonly calendarCells = computed(() => {
    const cursor = this.monthCursor();
    const offset = (new Date(cursor.getFullYear(), cursor.getMonth(), 1).getDay() + 6) % 7;
    const count = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    return [...Array<null>(offset).fill(null), ...Array.from({ length: count }, (_, index) => index + 1)];
  });
  readonly selectedDateSlots = computed(() => this.availability().filter((slot) => slot.session_date === this.selectedDate()));
  readonly selectedModuleName = computed(() => this.selectedModule()?.name ?? '');
  readonly selectedDateLabel = computed(() => {
    const date = this.selectedDate();
    return date ? new Intl.DateTimeFormat('fr-FR', {
      timeZone: 'Africa/Tunis',
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(new Date(`${date}T12:00:00Z`)) : '';
  });
  readonly monthLabel = computed(() => this.monthCursor().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }));

  constructor(private readonly formBuilder: FormBuilder, readonly data: PublicAcademyDataService) {
    this.form = this.formBuilder.nonNullable.group({
      childName: ['', [Validators.required, Validators.maxLength(120)]],
      parentName: ['', [Validators.required, Validators.maxLength(120)]],
      phone: ['', [Validators.required, Validators.pattern(/^[+\d][\d\s().-]{6,19}$/)]],
      remarks: ['', Validators.maxLength(1000)]
    });
  }

  async ngOnInit(): Promise<void> {
    if (!this.data.configured) {
      this.modulesLoading.set(false);
      return;
    }
    try {
      this.modules.set(await this.data.getModules());
    } catch (error) {
      this.error.set(this.errorText(error));
    } finally {
      this.modulesLoading.set(false);
    }
  }

  chooseAge(age: 'Enfant' | 'Adolescent'): void {
    this.ageGroup.set(age);
    this.step.set(2);
    this.error.set('');
  }

  chooseModule(module: AcademyModule): void {
    this.selectedModule.set(module);
    this.selectedDate.set('');
    this.selectedSlot.set(null);
    this.step.set(3);
    void this.loadAvailability();
  }

  async changeMonth(offset: number): Promise<void> {
    const cursor = this.monthCursor();
    this.monthCursor.set(new Date(cursor.getFullYear(), cursor.getMonth() + offset, 1));
    this.selectedDate.set('');
    this.selectedSlot.set(null);
    await this.loadAvailability();
  }

  selectDate(day: number): void {
    const cursor = this.monthCursor();
    const key = this.toDateKey(new Date(cursor.getFullYear(), cursor.getMonth(), day));
    if (!this.availability().some((slot) => slot.session_date === key && slot.remaining_places > 0)) return;
    this.selectedDate.set(key);
    this.selectedSlot.set(null);
  }

  chooseSlot(slot: AvailableSlot): void {
    if (slot.remaining_places < 1) return;
    this.selectedSlot.set(slot);
    this.step.set(5);
  }

  previousStep(): void {
    if (this.step() === 4) {
      this.step.set(3);
    } else if (this.step() > 1) {
      this.step.set(this.step() - 1);
    }
    this.error.set('');
  }

  stepForwardFromDate(): void {
    if (!this.selectedDate()) return;
    this.step.set(4);
  }

  dateKeyFor(day: number): string {
    const cursor = this.monthCursor();
    return this.toDateKey(new Date(cursor.getFullYear(), cursor.getMonth(), day));
  }

  isAvailable(day: number): boolean {
    const key = this.dateKeyFor(day);
    return this.availability().some((slot) => slot.session_date === key && slot.remaining_places > 0);
  }

  async submit(): Promise<void> {
    if (this.form.invalid || !this.selectedSlot() || !this.selectedModule() || !this.ageGroup() || this.sending()) {
      this.form.markAllAsTouched();
      return;
    }
    this.sending.set(true);
    this.error.set('');
    try {
      const values = this.form.getRawValue();
      const result = await this.data.reserve({
        slotId: this.selectedSlot()!.slot_id,
        moduleId: this.selectedModule()!.id,
        sessionDate: this.selectedDate(),
        childName: values.childName,
        parentName: values.parentName,
        parentPhone: values.phone,
        remarks: values.remarks
      });
      this.reservation.set(result);
    } catch (error) {
      this.error.set(this.errorText(error));
    } finally {
      this.sending.set(false);
    }
  }

  private async loadAvailability(): Promise<void> {
    const age = this.ageGroup();
    const module = this.selectedModule();
    if (!age || !module) return;
    const cursor = this.monthCursor();
    const month = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-01`;
    this.loading.set(true);
    this.error.set('');
    try {
      this.availability.set(await this.data.getAvailability(month, age, module.id));
    } catch (error) {
      this.availability.set([]);
      this.error.set(this.errorText(error));
    } finally {
      this.loading.set(false);
    }
  }

  private toDateKey(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  private errorText(error: unknown): string {
    return error instanceof Error ? error.message : 'Une erreur est survenue. Veuillez réessayer.';
  }
}