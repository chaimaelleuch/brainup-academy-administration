import { JsonPipe } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { AdminAuditLog, AdminOperationsService } from '../../admin/admin-operations.service';
import { DataTableComponent, TableAction, TableColumn } from '../data-table/data-table.component';

@Component({ selector: 'app-admin-audit', standalone: true, imports: [DataTableComponent, JsonPipe], templateUrl: './admin-audit.component.html', styleUrl: './admin-audit.component.css' })
export class AdminAuditComponent implements OnInit {
  readonly logs = signal<AdminAuditLog[]>([]);
  readonly filteredRows = signal<Record<string, unknown>[]>([]);
  readonly selected = signal<AdminAuditLog | null>(null);
  readonly from = signal('');
  readonly to = signal('');
  readonly action = signal('');
  readonly entity = signal('');
  readonly loading = signal(true);
  readonly error = signal('');
  readonly actions = signal<string[]>([]);
  readonly entities = signal<string[]>([]);
  readonly rowActions: TableAction[] = [{ id: 'details', label: 'Détails', requiredAction: 'view' }];
  readonly columns: TableColumn[] = [
    { key: 'created_at', label: 'Date', value: (row) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Africa/Tunis', dateStyle: 'short', timeStyle: 'short' }).format(new Date(String(row['created_at']))) },
    { key: 'actor_label', label: 'Utilisateur' }, { key: 'action', label: 'Action' }, { key: 'entity_table', label: 'Entité' },
    { key: 'entity_id', label: 'Identifiant' }, { key: 'before_json', label: 'Avant' }, { key: 'after_json', label: 'Après' }
  ];
  constructor(private readonly operations: AdminOperationsService) {}
  async ngOnInit(): Promise<void> { await this.load(); }
  async load(): Promise<void> {
    this.loading.set(true); this.error.set('');
    try {
      const logs = await this.operations.getAuditLogs({ from: this.from(), to: this.to(), action: this.action(), entity: this.entity() });
      this.logs.set(logs);
      this.actions.set([...new Set(logs.map((log) => log.action))].sort());
      this.entities.set([...new Set(logs.map((log) => log.entity_table))].sort());
      this.filteredRows.set(logs.map((log) => ({
        ...log,
        actor_label: Array.isArray(log.actor) ? log.actor[0]?.full_name ?? log.actor_id ?? 'Système' : log.actor?.full_name ?? log.actor_id ?? 'Système',
        before_json: log.before_data ? JSON.stringify(log.before_data) : '',
        after_json: log.after_data ? JSON.stringify(log.after_data) : ''
      })) as Record<string, unknown>[]);
    } catch (error) { this.error.set(error instanceof Error ? error.message : 'Le journal est indisponible. Vérifiez la permission Audit.'); }
    finally { this.loading.set(false); }
  }
  showDetails(row: Record<string, unknown>): void { this.selected.set(row as unknown as AdminAuditLog); }
  closeDetails(): void { this.selected.set(null); }
}
