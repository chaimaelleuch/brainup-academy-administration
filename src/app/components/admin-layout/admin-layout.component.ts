import { Component, computed, DestroyRef, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { filter } from 'rxjs';
import { AdminProfile, SupabaseAuthService } from '../../auth/supabase-auth.service';

@Component({ selector: 'app-admin-layout', standalone: true, imports: [RouterLink, RouterLinkActive, RouterOutlet, LucideAngularModule], templateUrl: './admin-layout.component.html', styleUrl: './admin-layout.component.css' })
export class AdminLayoutComponent {
  readonly profile = signal<AdminProfile | null>(null);
  readonly pageTitle = signal('Tableau de bord');
  readonly navigation: { label: string; icon: string; group: string; path: string | null; permissionKey?: string }[] = [
    { label: 'Tableau de bord', icon: 'layout-dashboard', group: 'PILOTAGE', path: '/admin/dashboard' },
    { label: 'Réservations', icon: 'calendar-days', group: 'ACTIVITÉ', path: '/admin/dashboard/reservations', permissionKey: 'bookings' },
    { label: 'Appels', icon: 'phone-call', group: 'ACTIVITÉ', path: '/admin/dashboard/appels', permissionKey: 'calls' },
    { label: 'Entretiens', icon: 'book-open', group: 'ACTIVITÉ', path: '/admin/dashboard/entretiens', permissionKey: 'interviews' },
    { label: 'Inscriptions', icon: 'graduation-cap', group: 'ACTIVITÉ', path: '/admin/dashboard/inscriptions', permissionKey: 'enrollments' },
    { label: 'Paiements restants', icon: 'wallet', group: 'ACTIVITÉ', path: '/admin/dashboard/paiements', permissionKey: 'payments' },
    { label: 'Comptabilité', icon: 'chart-no-axes-column-increasing', group: 'FINANCES', path: '/admin/dashboard/comptabilite', permissionKey: 'accounting' },
    { label: 'Factures et reçus', icon: 'receipt-text', group: 'FINANCES', path: null, permissionKey: 'receipts' },
    { label: 'Emploi du temps', icon: 'calendar-days', group: 'CONFIGURATION', path: '/admin/dashboard/emploi-du-temps', permissionKey: 'schedule' },
    { label: 'Utilisateurs', icon: 'users-round', group: 'CONFIGURATION', path: '/admin/dashboard/utilisateurs', permissionKey: 'users' },
    { label: 'Journal d’audit', icon: 'scroll-text', group: 'CONFIGURATION', path: '/admin/dashboard/audit', permissionKey: 'audit' },
   {
  label: 'Nouveautés',
    icon: 'sparkles',
  group: 'COMMUNICATION',
  path: '/admin/dashboard/nouveautes',
  permissionKey: 'news'
},
    { label: 'Paramètres', icon: 'settings', group: 'CONFIGURATION', path: '/admin/dashboard/parametres', permissionKey: 'settings' }
 
  ];
  readonly visibleNavigation = computed(() => {
    const profile = this.profile();
    if (!profile) return this.navigation.filter((item) => item.label === 'Tableau de bord');
    if (profile.is_active && profile.role_name.trim().toLocaleLowerCase('fr') === 'administrateur principal') return this.navigation;
    const viewable = new Set(profile.permissions.filter((permission) => permission.can_view).map((permission) => permission.module_key));
    return this.navigation.filter((item) => !item.permissionKey || viewable.has(item.permissionKey));
  });
  readonly groups = ['PILOTAGE', 'ACTIVITÉ','COMMUNICATION', 'FINANCES', 'CONFIGURATION'];
  readonly visibleGroups = computed(() => this.groups.filter((group) => this.visibleNavigation().some((item) => item.group === group)));

  constructor(private readonly auth: SupabaseAuthService, private readonly router: Router, destroyRef: DestroyRef) {
    void this.loadProfile();
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd), takeUntilDestroyed(destroyRef))
      .subscribe(() => this.updatePageTitle());
    this.updatePageTitle();
  }

  async signOut(): Promise<void> {
    await this.auth.signOut();
    await this.router.navigateByUrl('/admin');
  }

  private async loadProfile(): Promise<void> {
    try { this.profile.set(await this.auth.getProfile()); } catch { this.profile.set(null); }
  }

  private updatePageTitle(): void {
    const currentPath = this.router.url.split('?')[0];
    const item = this.navigation.find((entry) => entry.path === currentPath);
    this.pageTitle.set(item?.label ?? 'Administration');
  }
}