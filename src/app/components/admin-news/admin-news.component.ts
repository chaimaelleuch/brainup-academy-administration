
import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import {
  ParentNews,
  ParentNewsService
} from '../../admin/parent-news.service';

@Component({
  selector: 'app-admin-news',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DatePipe
  ],
  templateUrl: './admin-news.component.html',
  styleUrl: './admin-news.component.css'
})
export class AdminNewsComponent implements OnInit {

  private readonly fb = inject(FormBuilder);
  private readonly newsService = inject(ParentNewsService);

  readonly news = signal<ParentNews[]>([]);

  readonly loading = signal(true);
  readonly saving = signal(false);

  readonly error = signal('');
  readonly notice = signal('');

  readonly newsForm = this.fb.nonNullable.group({
    title: ['', Validators.required],
    category: ['Information', Validators.required],
    image_url: [''],
    summary: ['', Validators.required],
    content: ['', Validators.required],
    is_published: [false]
  });

  // ====================================
  // INITIALISATION
  // ====================================

  async ngOnInit(): Promise<void> {
    await this.loadNews();
  }

  // ====================================
  // CHARGER LES NOUVEAUTÉS DE SUPABASE
  // ====================================

  async loadNews(): Promise<void> {

    this.loading.set(true);
    this.error.set('');

    try {

      const records = await this.newsService.getAllNews();

      this.news.set(records);

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.loading.set(false);
    }
  }

  // ====================================
  // AJOUTER UNE NOUVEAUTÉ
  // ====================================

  async saveNews(): Promise<void> {

    if (this.newsForm.invalid || this.saving()) {

      this.newsForm.markAllAsTouched();
      return;
    }

    const value = this.newsForm.getRawValue();

    this.saving.set(true);
    this.error.set('');
    this.notice.set('');

    try {

      const created = await this.newsService.createNews({

        title: value.title.trim(),

        category: value.category,

        summary: value.summary.trim() || null,

        content: value.content.trim(),

        image_url: value.image_url.trim() || null,

        is_published: value.is_published

      });

      // Ajouter immédiatement la nouveauté dans la liste
      this.news.update(items => [
        created,
        ...items
      ]);

      this.newsForm.reset({
        title: '',
        category: 'Information',
        image_url: '',
        summary: '',
        content: '',
        is_published: false
      });

      this.notice.set(
        created.is_published
          ? 'Nouveauté enregistrée et publiée avec succès.'
          : 'Nouveauté enregistrée en brouillon.'
      );

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);
    }
  }

  // ====================================
  // SUPPRIMER UNE NOUVEAUTÉ
  // ====================================

  async deleteNews(id: string): Promise<void> {

    if (this.saving()) return;

    const confirmed = confirm(
      'Voulez-vous vraiment supprimer cette nouveauté ?'
    );

    if (!confirmed) return;

    this.saving.set(true);
    this.error.set('');
    this.notice.set('');

    try {

      await this.newsService.deleteNews(id);

      this.news.update(items =>
        items.filter(item => item.id !== id)
      );

      this.notice.set('Nouveauté supprimée avec succès.');

    } catch (error) {

      this.error.set(this.errorMessage(error));

    } finally {

      this.saving.set(false);
    }
  }

  // ====================================
  // GESTION DES ERREURS
  // ====================================

  private errorMessage(error: unknown): string {

    if (error instanceof Error) {
      return error.message;
    }

    if (error && typeof error === 'object' && 'message' in error) {
      return String(error.message);
    }

    return 'Une erreur inconnue est survenue.';
  }
}
