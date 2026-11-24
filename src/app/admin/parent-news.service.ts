
import { Injectable, inject } from '@angular/core';
import { SupabaseClient } from '@supabase/supabase-js';
import { SupabaseClientService } from '../core/supabase-client.service';

export interface ParentNews {
  id: string;
  title: string;
  category: string;
  summary: string | null;
  content: string;
  image_url: string | null;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ParentNewsInput {
  title: string;
  category: string;
  summary: string | null;
  content: string;
  image_url: string | null;
  is_published: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class ParentNewsService {

  private readonly supabase = inject(SupabaseClientService);

  private client(): SupabaseClient {
    return this.supabase.requireClient();
  }

  // Récupérer toutes les nouveautés pour l'administration
  async getAllNews(): Promise<ParentNews[]> {

    const { data, error } = await this.client()
      .from('parent_news')
      .select(`
        id,
        title,
        category,
        summary,
        content,
        image_url,
        is_published,
        published_at,
        created_at,
        updated_at
      `)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return (data ?? []) as ParentNews[];
  }

  // Récupérer uniquement les nouveautés publiées pour les parents
  async getPublishedNews(): Promise<ParentNews[]> {

    const { data, error } = await this.client()
      .from('parent_news')
      .select(`
        id,
        title,
        category,
        summary,
        content,
        image_url,
        is_published,
        published_at,
        created_at,
        updated_at
      `)
      .eq('is_published', true)
      .order('published_at', { ascending: false });

    if (error) throw error;

    return (data ?? []) as ParentNews[];
  }

  // Ajouter une nouveauté
async createNews(input: ParentNewsInput): Promise<ParentNews> {

  const { data: { user }, error: authError } =
    await this.client().auth.getUser();

  if (authError) throw authError;

  if (!user) {
    throw new Error(
      'Aucun utilisateur Supabase connecté. Reconnectez-vous.'
    );
  }

  console.log('Utilisateur connecté :', user.id);

  const now = new Date().toISOString();

  const { data, error } = await this.client()
    .from('parent_news')
    .insert({
      ...input,
      published_at: input.is_published ? now : null,
      updated_at: now
    })
    .select()
    .single();

  if (error) throw error;

  return data as ParentNews;
}

  // Supprimer une nouveauté
  async deleteNews(id: string): Promise<void> {

    const { error } = await this.client()
      .from('parent_news')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }
}
