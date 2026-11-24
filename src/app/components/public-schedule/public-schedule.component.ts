
import { Component, computed, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';

import {
  AcademyModule,
  AcademySlot,
  PublicAcademyDataService
} from '../../public/public-academy-data.service';

interface ScheduleDay {
  weekday: number;
  label: string;
  modules: AcademyModule[];
  slots: AcademySlot[];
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

  readonly loading = signal(true);
  readonly error = signal('');

  // ==========================================
  // EMPLOI DU TEMPS
  // ==========================================

  readonly schedule = computed<ScheduleDay[]>(() => {

    // Les sept jours de la semaine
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

    return [...names.entries()]

      .map(([weekday, label]) => ({

        weekday,

        label,

        modules: modules.filter(
          module => Number(module.weekday) === weekday
        ),

        slots: slots.filter(
          slot =>
            Number(slot.weekday) === weekday &&
            slot.age_group === this.ageGroup()
        )

      }))

      // Afficher uniquement les jours qui possèdent
      // des créneaux et au moins un module.
      .filter(day =>
        day.modules.length > 0 &&
        day.slots.length > 0
      );

  });

  constructor(
    readonly data: PublicAcademyDataService
  ) {}

  // ==========================================
  // CHARGEMENT DES DONNÉES
  // ==========================================

  async ngOnInit(): Promise<void> {

    if (!this.data.configured) {

      this.loading.set(false);
      return;

    }

    try {

      const [modules, slots] = await Promise.all([

        this.data.getModules(),

        this.data.getSlots()

      ]);

      this.modules.set(modules);

      this.slots.set(slots);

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
