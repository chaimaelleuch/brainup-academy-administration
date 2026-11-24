import { Routes } from '@angular/router';
import { adminGuard } from './auth/admin.guard';
import { permissionGuard } from './auth/permission.guard';
import { AdminLayoutComponent } from './components/admin-layout/admin-layout.component';
import { AdminLoginComponent } from './components/admin-login/admin-login.component';
import { PublicHomeComponent } from './components/public-home/public-home.component';

export const routes: Routes = [
	{ path: '', component: PublicHomeComponent },
	{ path: 'reserver', loadComponent: () => import('./components/public-booking/public-booking.component').then((module) => module.PublicBookingComponent) },
	{ path: 'emploi-du-temps', loadComponent: () => import('./components/public-schedule/public-schedule.component').then((module) => module.PublicScheduleComponent) },
	{
    path: 'nouveautes',
    loadComponent: () =>
        import('./components/public-news/public-news.component')
            .then(module => module.PublicNewsComponent)
},
	{ path: 'admin/reinitialiser', loadComponent: () => import('./components/admin-reset-password/admin-reset-password.component').then((module) => module.AdminResetPasswordComponent) },
	{ path: 'admin', component: AdminLoginComponent },
	
	{
		path: 'admin/dashboard',
		component: AdminLayoutComponent,
		canActivate: [adminGuard],
		children: [
			{
    path: 'nouveautes',
    canActivate: [permissionGuard],
    data: { permission: { module: 'news' } },
    loadComponent: () =>
        import('./components/admin-news/admin-news.component')
            .then(module => module.AdminNewsComponent)
},
			{ path: '', pathMatch: 'full', loadComponent: () => import('./components/admin-overview/admin-overview.component').then((module) => module.AdminOverviewComponent) },
			{ path: 'reservations', canActivate: [permissionGuard], data: { permission: { module: 'bookings' } }, loadComponent: () => import('./components/admin-bookings/admin-bookings.component').then((module) => module.AdminBookingsComponent) },
			{ path: 'appels', canActivate: [permissionGuard], data: { permission: { module: 'calls' } }, loadComponent: () => import('./components/admin-calls/admin-calls.component').then((module) => module.AdminCallsComponent) },
			{ path: 'entretiens', canActivate: [permissionGuard], data: { permission: { module: 'interviews' } }, loadComponent: () => import('./components/admin-interviews/admin-interviews.component').then((module) => module.AdminInterviewsComponent) },
			{ path: 'inscriptions', canActivate: [permissionGuard], data: { permission: { module: 'enrollments' } }, loadComponent: () => import('./components/admin-enrollments/admin-enrollments.component').then((module) => module.AdminEnrollmentsComponent) },
			{ path: 'paiements', canActivate: [permissionGuard], data: { permission: { module: 'payments' } }, loadComponent: () => import('./components/admin-payments/admin-payments.component').then((module) => module.AdminPaymentsComponent) },
			{ path: 'comptabilite', canActivate: [permissionGuard], data: { permission: { module: 'accounting' } }, loadComponent: () => import('./components/admin-accounting/admin-accounting.component').then((module) => module.AdminAccountingComponent) },
			{ path: 'emploi-du-temps', canActivate: [permissionGuard], data: { permission: { module: 'schedule' } }, loadComponent: () => import('./components/admin-schedule/admin-schedule.component').then((module) => module.AdminScheduleComponent) },
			{ path: 'utilisateurs', canActivate: [permissionGuard], data: { permission: { module: 'users' } }, loadComponent: () => import('./components/admin-users/admin-users.component').then((module) => module.AdminUsersComponent) },
			{ path: 'audit', canActivate: [permissionGuard], data: { permission: { module: 'audit' } }, loadComponent: () => import('./components/admin-audit/admin-audit.component').then((module) => module.AdminAuditComponent) },
			{ path: 'parametres', canActivate: [permissionGuard], data: { permission: { module: 'settings' } }, loadComponent: () => import('./components/admin-settings/admin-settings.component').then((module) => module.AdminSettingsComponent) }
		]
	},
	{ path: '**', redirectTo: '' }
];
