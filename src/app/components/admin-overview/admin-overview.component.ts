import { DecimalPipe } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { ChartConfiguration } from 'chart.js';
import { BaseChartDirective, provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { AdminOperationsService, DashboardData } from '../../admin/admin-operations.service';
import { formatDateInTunis, todayInTunis, timeInTunis } from '../../admin/admin-date.utils';
import { AdminProfile, SupabaseAuthService } from '../../auth/supabase-auth.service';
import { hasModulePermission } from '../../auth/permission-check';

@Component({ selector: 'app-admin-overview', standalone: true, imports: [RouterLink, BaseChartDirective, DecimalPipe], providers: [provideCharts(withDefaultRegisterables())], templateUrl: './admin-overview.component.html', styleUrl: './admin-overview.component.css' })
export class AdminOverviewComponent implements OnInit {
  readonly profile = signal<AdminProfile | null>(null);
  readonly data = signal<DashboardData | null>(null);
  readonly months = signal(12);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly periodOptions = [6, 12, 24];
  readonly financeChart: ChartConfiguration<'bar'>['data'] = { labels: [], datasets: [] };
  readonly financeOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom' }, tooltip: { mode: 'index', intersect: false } },
    scales: { y: { beginAtZero: true, ticks: { callback: (value) => `${value} DT` } } }
  };
  readonly enrollmentChart: ChartConfiguration<'line'>['data'] = { labels: [], datasets: [] };
  readonly lineOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { intersect: false } },
    scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
  };
  readonly moduleChart: ChartConfiguration<'doughnut'>['data'] = { labels: [], datasets: [] };
  readonly ageChart: ChartConfiguration<'doughnut'>['data'] = { labels: [], datasets: [] };
  readonly categoryChart: ChartConfiguration<'doughnut'>['data'] = { labels: [], datasets: [] };
  readonly doughnutOptions: ChartConfiguration<'doughnut'>['options'] = { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } };
  readonly today = todayInTunis();
  readonly displayDate = formatDateInTunis(this.today);

  constructor(private readonly operations: AdminOperationsService, private readonly auth: SupabaseAuthService) {}
  async ngOnInit(): Promise<void> { await this.load(); }
  async load(): Promise<void> {
    this.loading.set(true); this.error.set('');
    try {
      const [profile, data] = await Promise.all([this.auth.getProfile(), this.operations.getDashboardData(this.months())]);
      this.profile.set(profile); this.data.set(data); this.updateCharts(data);
    } catch (error) { this.error.set(error instanceof Error ? error.message : 'Les données du tableau de bord sont indisponibles. Vérifiez les migrations et permissions.'); }
    finally { this.loading.set(false); }
  }
  async changePeriod(event: Event): Promise<void> { this.months.set(Number((event.target as HTMLSelectElement).value)); await this.load(); }
  canView(module: string): boolean {
    return hasModulePermission(this.profile(), module, 'view');
  }
  formatDate(value: string): string { return formatDateInTunis(value); }
  formatTime(value: string): string { return timeInTunis(value); }
  private updateCharts(data: DashboardData): void {
    this.financeChart.labels = data.financeByMonth.map((point) => point.month);
    this.financeChart.datasets = [
      { label: 'Recettes', data: data.financeByMonth.map((point) => Number(point.revenue)), backgroundColor: '#0e8a96', borderRadius: 3 },
      { label: 'Dépenses payées', data: data.financeByMonth.map((point) => Number(point.expenses)), backgroundColor: '#f7841e', borderRadius: 3 }
    ];
    this.enrollmentChart.labels = data.enrollmentsByMonth.map((point) => point.month);
    this.enrollmentChart.datasets = [{ label: 'Inscriptions', data: data.enrollmentsByMonth.map((point) => point.total), borderColor: '#0e8a96', backgroundColor: 'rgba(14,138,150,.13)', fill: true, tension: .28 }];
    this.moduleChart.labels = data.bookingsByModule.map((point) => point.label);
    this.moduleChart.datasets = [{ data: data.bookingsByModule.map((point) => point.total), backgroundColor: ['#0e8a96','#f7841e','#71b8a8','#d95f59','#80a6d8','#e3b94f','#367980','#bd7a49','#63a6b0','#8c9a63'] }];
    this.ageChart.labels = data.bookingsByAge.map((point) => point.label);
    this.ageChart.datasets = [{ data: data.bookingsByAge.map((point) => point.total), backgroundColor: ['#1aa6a6','#f7841e'] }];
    this.categoryChart.labels = data.expensesByCategory.map((point) => point.label);
    this.categoryChart.datasets = [{ data: data.expensesByCategory.map((point) => Number(point.total)), backgroundColor: ['#0e8a96','#f7841e','#65a5b0','#d96a51','#80a6d8','#e3b94f','#5b7f69','#bc7a49','#7c8790'] }];
  }
}