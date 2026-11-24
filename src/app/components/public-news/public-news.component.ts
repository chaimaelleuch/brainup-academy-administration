
import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import {
  ParentNews,
  ParentNewsService
} from '../../admin/parent-news.service';

@Component({
  selector: 'app-public-news',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe
  ],
  templateUrl: './public-news.component.html',
  styleUrl: './public-news.component.css'
})
export class PublicNewsComponent implements OnInit {

  private readonly newsService = inject(ParentNewsService);

  // Liste des nouveautés publiées
  readonly news = signal<ParentNews[]>([]);

  // États de la page
  readonly loading = signal(true);
  readonly error = signal('');

  // Nouveauté actuellement ouverte
  readonly expandedNewsId = signal<string | null>(null);

  // =====================================
  // INITIALISATION
  // =====================================

  async ngOnInit(): Promise<void> {
    await this.loadNews();
  }

  // =====================================
  // CHARGER LES NOUVEAUTÉS
  // =====================================

  async loadNews(): Promise<void> {

    this.loading.set(true);
    this.error.set('');

    try {

      const records = await this.newsService.getPublishedNews();

      this.news.set(records);

    } catch (error) {

      console.error('Erreur chargement nouveautés :', error);

      this.error.set(
        error instanceof Error
          ? error.message
          : 'Impossible de charger les nouveautés.'
      );

    } finally {

      this.loading.set(false);
    }
  }

  // =====================================
  // OUVRIR / FERMER UNE NOUVEAUTÉ
  // =====================================

  toggleNews(id: string): void {

    this.expandedNewsId.update(current =>
      current === id ? null : id
    );
  }
}
