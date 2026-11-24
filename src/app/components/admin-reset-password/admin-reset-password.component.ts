import { Component, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { SupabaseClientService } from '../../core/supabase-client.service';

@Component({ selector: 'app-admin-reset-password', standalone: true, imports: [ReactiveFormsModule], templateUrl: './admin-reset-password.component.html', styleUrl: './admin-reset-password.component.css' })
export class AdminResetPasswordComponent {
  readonly saving = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  readonly form;
  constructor(private readonly formBuilder: FormBuilder, private readonly supabase: SupabaseClientService, private readonly router: Router) {
    this.form = this.formBuilder.nonNullable.group({ password: ['', [Validators.required, Validators.minLength(10)]], confirmation: ['', Validators.required] });
  }
  async updatePassword(): Promise<void> {
    if (this.form.invalid || this.saving()) return;
    const value = this.form.getRawValue();
    if (value.password !== value.confirmation) { this.error.set('Les deux mots de passe ne correspondent pas.'); return; }
    this.saving.set(true); this.error.set(''); this.notice.set('');
    try {
      const { error } = await this.supabase.requireClient().auth.updateUser({ password: value.password });
      if (error) throw error;
      this.notice.set('Accès réinitialisé. Vous pouvez vous connecter avec votre nouveau mot de passe.');
      this.form.reset({ password: '', confirmation: '' });
      await this.router.navigateByUrl('/admin');
    } catch (error) { this.error.set(error instanceof Error ? error.message : 'Le lien est invalide ou expiré. Demandez une nouvelle réinitialisation.'); }
    finally { this.saving.set(false); }
  }
}
