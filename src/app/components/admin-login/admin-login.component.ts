import { Component, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { SupabaseAuthService } from '../../auth/supabase-auth.service';

@Component({ selector: 'app-admin-login', standalone: true, imports: [ReactiveFormsModule, LucideAngularModule], templateUrl: './admin-login.component.html', styleUrl: './admin-login.component.css' })
export class AdminLoginComponent {
  readonly busy = signal(false);
  readonly errorMessage = signal('');
  readonly form;
  constructor(private readonly formBuilder: FormBuilder, readonly auth: SupabaseAuthService, private readonly router: Router) {
    this.form = this.formBuilder.nonNullable.group({ email: ['', [Validators.required, Validators.email]], password: ['', Validators.required] });
  }
  async submit(): Promise<void> {
    if (this.form.invalid || this.busy()) return;
    this.busy.set(true);
    this.errorMessage.set('');
    try {
      const { email, password } = this.form.getRawValue();
      await this.auth.signIn(email, password);
      const profile = await this.auth.getProfile();
      if (!profile?.is_active) { await this.auth.signOut(); throw new Error('Ce compte n’a pas accès à l’administration.'); }
      await this.router.navigateByUrl('/admin/dashboard');
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Connexion impossible.');
    } finally { this.busy.set(false); }
  }
}