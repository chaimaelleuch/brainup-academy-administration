import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { ParentNewsService } from '../../admin/parent-news.service';
@Component({
  selector: 'app-public-home',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  templateUrl: './public-home.component.html',
  styleUrl: './public-home.component.css'
})
export class PublicHomeComponent implements OnInit {

  private readonly newsService = inject(ParentNewsService);

  // Le point orange est visible si une nouveauté
  // a été publiée depuis moins de 3 jours.
  readonly hasRecentNews = signal(false);

  readonly newsBadgeDays = 3;

  async ngOnInit(): Promise<void> {
    await this.checkRecentNews();
  }

  async checkRecentNews(): Promise<void> {

    try {

      const news = await this.newsService.getPublishedNews();

      const now = Date.now();
      const duration = this.newsBadgeDays * 24 * 60 * 60 * 1000;

      const hasRecent = news.some(item => {

        const publicationDate = item.published_at || item.created_at;

        const timestamp = new Date(publicationDate).getTime();

        return (
          Number.isFinite(timestamp) &&
          timestamp <= now &&
          now - timestamp < duration
        );

      });

      this.hasRecentNews.set(hasRecent);

    } catch (error) {

      console.error(
        'Erreur de vérification des nouveautés :',
        error
      );

      this.hasRecentNews.set(false);
    }
  }
}