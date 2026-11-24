import { Component, EventEmitter, Input, OnInit, Output, signal } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { AdminProfile, SupabaseAuthService } from '../../auth/supabase-auth.service';
import { hasModulePermission } from '../../auth/permission-check';

export interface TableColumn { key: string; label: string; value?: (row: Record<string, unknown>) => string | number | null; }
export interface TableAction { id: string; label: string; requiredAction?: 'view' | 'create' | 'update' | 'delete' | 'export'; visible?: (row: Record<string, unknown>) => boolean; }

@Component({ selector: 'app-data-table', standalone: true, imports: [LucideAngularModule], templateUrl: './data-table.component.html', styleUrl: './data-table.component.css' })
export class DataTableComponent implements OnInit {
  @Input({ required: true }) title = '';
  @Input({ required: true }) columns: TableColumn[] = [];
  @Input() rows: Record<string, unknown>[] = [];
  @Input() exportFileName = 'brainup-export';
  @Input() pageSize = 8;
  @Input() actions: TableAction[] = [];
  @Input() permissionModule = '';
  readonly profile = signal<AdminProfile | null>(null);
  @Output() rowAction = new EventEmitter<{ actionId: string; row: Record<string, unknown> }>();
  page = 0;
  constructor(private readonly auth: SupabaseAuthService) {}
  get canUpdate(): boolean {
  return !this.permissionModule || this.can('update');
}
  async ngOnInit(): Promise<void> { try { this.profile.set(await this.auth.getProfile()); } catch { this.profile.set(null); } }
  get canExport(): boolean { return !this.permissionModule || this.can('export'); }
  get hasActions(): boolean { return this.actions.some((action) => this.can(action.requiredAction ?? 'update')); }
  isActionVisible(action: TableAction, row: Record<string, unknown>): boolean { return this.can(action.requiredAction ?? 'update') && (!action.visible || action.visible(row)); }
  get visibleRows(): Record<string, unknown>[] { return this.rows.slice(this.page * this.pageSize, (this.page + 1) * this.pageSize); }
  get pageCount(): number { return Math.max(1, Math.ceil(this.rows.length / this.pageSize)); }
  cellValue(row: Record<string, unknown>, column: TableColumn): string | number {
    const value = column.value ? column.value(row) : row[column.key];
    return value === null || value === undefined ? '—' : String(value);
  }
  async exportExcel(): Promise<void> {
    if (!this.canExport) return;
    const { default: ExcelJS } = await import('exceljs');
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'BrainUp Innovation Academy';
    const sheet = workbook.addWorksheet(this.title.slice(0, 31) || 'Données');
    sheet.columns = this.columns.map((column) => ({ header: column.label, key: column.key, width: 24 }));
    sheet.addRows(this.rows.map((row) => Object.fromEntries(this.columns.map((column) => {
      const value = column.value ? column.value(row) : row[column.key];
      return [column.key, value ?? ''];
    }))));
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0E8A96' } };
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${this.exportFileName}-${new Date().toISOString().slice(0, 10)}.xlsx`;
    link.click();
    URL.revokeObjectURL(url);
  }
  @Output() cellCheckboxChange = new EventEmitter<{
  row: Record<string, unknown>;
  checked: boolean;
}>();

isCheckboxColumn(column: TableColumn): boolean {
  return column.key === 'is_present';
}

onCheckboxChange(row: Record<string, unknown>, event: Event): void {
  const checked = (event.target as HTMLInputElement).checked;

  this.cellCheckboxChange.emit({ row, checked });
}
  private can(action: 'view' | 'create' | 'update' | 'delete' | 'export'): boolean {
    if (!this.permissionModule) return true;
    return hasModulePermission(this.profile(), this.permissionModule, action);
  }
}