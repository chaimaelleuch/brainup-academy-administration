
import { Component, computed, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideAngularModule,
  Users,
  GraduationCap,
  Calendar,
  ArrowRight,
  Clock3,
  Lightbulb
} from 'lucide-angular';
import {
  AcademyModule,
  AcademySlot,
  AcademySlotModule,
  PublicAcademyDataService
} from '../../public/public-academy-data.service';

interface ScheduleSlotWithModules extends AcademySlot {
  modules: AcademyModule[];
}

interface ScheduleDay {
  weekday: number;
  label: string;
  slots: ScheduleSlotWithModules[];
  moduleCount: number;
}

@Component({
  selector: 'app-public-schedule',
  standalone: true,
  imports: [
    RouterLink,
    LucideAngularModule
  ],
  templateUrl: './public-schedule.component.html',
  styleUrl: './public-schedule.component.css'
})
export class PublicScheduleComponent implements OnInit {

  readonly ageGroup = signal<'Enfant' | 'Adolescent'>('Enfant');

  readonly modules = signal<AcademyModule[]>([]);
  readonly slots = signal<AcademySlot[]>([]);
  readonly slotModules = signal<AcademySlotModule[]>([]);

  readonly loading = signal(true);
  readonly error = signal('');

  readonly schedule = computed<ScheduleDay[]>(() => {

    const names = new Map<number, string>([
      [1, 'Lundi'],
      [2, 'Mardi'],
      [3, 'Mercredi'],
      [4, 'Jeudi'],
      [5, 'Vendredi'],
      [6, 'Samedi'],
      [0, 'Dimanche']
    ]);

    const modules = this.modules();
    const slots = this.slots();
    const relations = this.slotModules();
    const selectedAge = this.ageGroup();

    return [...names.entries()]

      .map(([weekday, label]) => {

        const daySlots: ScheduleSlotWithModules[] = slots

          .filter(slot =>
            Number(slot.weekday) === weekday &&
            slot.age_group === selectedAge
          )

          .map(slot => {

            // Récupérer uniquement les modules associés
            // à CE créneau dans slot_modules.
            const moduleIds = relations
              .filter(relation => relation.slot_id === slot.id)
              .map(relation => relation.module_id);

            const slotModules = modules.filter(module =>
              moduleIds.includes(module.id)
            );

            return {
              ...slot,
              modules: slotModules
            };

          })

          // Ne pas afficher les créneaux sans module.
          .filter(slot => slot.modules.length > 0);

        return {
          weekday,
          label,
          slots: daySlots,
          moduleCount: daySlots.reduce(
            (total, slot) => total + slot.modules.length,
            0
          )
        };

      })

      // Ne pas afficher les jours sans créneau disponible.
      .filter(day => day.slots.length > 0);

  });

  constructor(
    readonly data: PublicAcademyDataService
  ) {}

  async ngOnInit(): Promise<void> {

    if (!this.data.configured) {
      this.loading.set(false);
      return;
    }

    try {

      const [modules, slots, slotModules] = await Promise.all([

        this.data.getModules(),

        this.data.getSlots(),

        this.data.getSlotModules()

      ]);

      this.modules.set(modules);
      this.slots.set(slots);
      this.slotModules.set(slotModules);

    } catch (error) {

      this.error.set(
        error instanceof Error
          ? error.message
          : 'Impossible de charger le planning.'
      );

    } finally {

      this.loading.set(false);

    }

  }

}
