import { DecimalPipe } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TDocumentDefinitions, TVirtualFileSystem } from 'pdfmake/interfaces';
import { AccountBalance, AdminAccount, AdminCashMovement, AdminExpense, AdminOperationsService, PaymentMode } from '../../admin/admin-operations.service';
import { todayInTunis, formatDateInTunis } from '../../admin/admin-date.utils';
import { PermissionDirective } from '../../auth/permission.directive';
import { DataTableComponent, TableColumn } from '../data-table/data-table.component';

type AccountingTab = 'journal' | 'expenses' | 'reports';
interface MonthlyReport { month: string; revenue: number; paid_expenses: number; net_cash_movement: number; }
interface CategoryReport { category_id: string; category: string; paid_amount: number; paid_count: number; }

@Component({ selector: 'app-admin-accounting', standalone: true, imports: [ReactiveFormsModule, DataTableComponent, DecimalPipe, PermissionDirective], templateUrl: './admin-accounting.component.html', styleUrl: './admin-accounting.component.css' })
export class AdminAccountingComponent implements OnInit {
  readonly tab = signal<AccountingTab>('journal');
  readonly balances = signal<AccountBalance[]>([]);
  readonly accounts = signal<AdminAccount[]>([]);
  readonly paymentModes = signal<PaymentMode[]>([]);
  readonly expenses = signal<AdminExpense[]>([]);
  readonly movements = signal<AdminCashMovement[]>([]);
  readonly categories = signal<{ id: string; name: string }[]>([]);
  readonly monthlyReport = signal<MonthlyReport[]>([]);
  readonly categoryReport = signal<CategoryReport[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  readonly expenseDialog = signal(false);
  readonly revenueDialog = signal(false);
  readonly transferDialog = signal(false);
  readonly newCategoryName = signal('');
  readonly revenueRequestId = signal('');
  readonly transferRequestId = signal('');
  readonly today = todayInTunis();
  readonly expenseForm;
  readonly revenueForm;
  readonly transferForm;
  readonly expenseColumns: TableColumn[] = [
    { key: 'expense_date', label: 'Date', value: (row) => formatDateInTunis(String(row['expense_date'])) },
    { key: 'category', label: 'Catégorie', value: (row) => (row['category'] as AdminExpense['category'])?.name ?? '—' },
    { key: 'description', label: 'Description' }, { key: 'supplier', label: 'Fournisseur' }, { key: 'amount', label: 'Montant (DT)' },
    { key: 'payment_method', label: 'Mode' }, { key: 'account_id', label: 'Compte', value: (row) => this.accounts().find((account) => account.id === row['account_id'])?.name ?? '—' },
    { key: 'is_paid', label: 'État', value: (row) => row['is_paid'] ? 'Payée' : 'À payer' }
  ];
  readonly movementColumns: TableColumn[] = [
    { key: 'movement_date', label: 'Date', value: (row) => formatDateInTunis(String(row['movement_date'])) },
    { key: 'account_id', label: 'Compte', value: (row) => this.accounts().find((account) => account.id === row['account_id'])?.name ?? '—' },
    { key: 'direction', label: 'Sens', value: (row) => row['direction'] === 'in' ? 'Entrée' : 'Sortie' },
    { key: 'movement_kind', label: 'Nature' }, { key: 'amount', label: 'Montant (DT)' },
    { key: 'description', label: 'Description' }, { key: 'payment_method', label: 'Mode' }, { key: 'reference', label: 'Référence' }
  ];
  readonly monthlyColumns: TableColumn[] = [
    { key: 'month', label: 'Mois' }, { key: 'revenue', label: 'Recettes (DT)' },
    { key: 'paid_expenses', label: 'Dépenses payées (DT)' }, { key: 'net_cash_movement', label: 'Flux net (DT)' }
  ];
  readonly categoryColumns: TableColumn[] = [
    { key: 'category', label: 'Catégorie' }, { key: 'paid_amount', label: 'Montant payé (DT)' }, { key: 'paid_count', label: 'Nombre de dépenses' }
  ];
  constructor(private readonly formBuilder: FormBuilder, private readonly operations: AdminOperationsService) {
    this.expenseForm = this.formBuilder.nonNullable.group({ expenseDate: [this.today, Validators.required], categoryId: ['', Validators.required], description: ['', Validators.required], amount: [0, [Validators.required, Validators.min(0.001)]], paymentMethod: ['Espèces', Validators.required], supplier: [''], accountId: ['', Validators.required], isPaid: [true] });
    this.revenueForm = this.formBuilder.nonNullable.group({ movementDate: [this.today, Validators.required], amount: [0, [Validators.required, Validators.min(0.001)]], description: ['', Validators.required], paymentMethod: ['Espèces', Validators.required], accountId: ['', Validators.required], reference: [''] });
    this.transferForm = this.formBuilder.nonNullable.group({ date: [this.today, Validators.required], sourceId: ['', Validators.required], destinationId: ['', Validators.required], amount: [0, [Validators.required, Validators.min(0.001)]], description: ['Transfert interne', Validators.required] });
  }
  async ngOnInit(): Promise<void> { await this.load(); }
  async load(): Promise<void> {
    this.loading.set(true); this.error.set('');
    try {
      const [balances, accounts, expenses, movements, categories, monthly, categoryReport, paymentModes] = await Promise.all([
        this.operations.getAccountBalances(), this.operations.getAccounts(), this.operations.getExpenses(), this.operations.getCashMovements(),
        this.operations.getExpenseCategories(), this.operations.getMonthlyReport(), this.operations.getExpenseReport(), this.operations.getPaymentModes()
      ]);
      this.balances.set(balances); this.accounts.set(accounts); this.expenses.set(expenses); this.movements.set(movements);
      this.categories.set(categories); this.monthlyReport.set(monthly); this.categoryReport.set(categoryReport); this.paymentModes.set(paymentModes);
      const firstAccount = accounts[0]?.id ?? '';
      if (!this.expenseForm.controls.accountId.value) this.expenseForm.controls.accountId.setValue(firstAccount);
      if (!this.revenueForm.controls.accountId.value) this.revenueForm.controls.accountId.setValue(firstAccount);
      if (!this.transferForm.controls.sourceId.value) this.transferForm.controls.sourceId.setValue(firstAccount);
      if (!this.transferForm.controls.destinationId.value) this.transferForm.controls.destinationId.setValue(accounts.find((account) => account.id !== firstAccount)?.id ?? '');
      if (!this.expenseForm.controls.categoryId.value && categories.length) this.expenseForm.controls.categoryId.setValue(categories[0].id);
    } catch (error) { this.error.set(this.errorMessage(error)); }
    finally { this.loading.set(false); }
  }
  setTab(tab: AccountingTab): void { this.tab.set(tab); }
  openExpense(): void { this.expenseDialog.set(true); this.error.set(''); this.expenseForm.reset({ expenseDate: this.today, categoryId: this.categories()[0]?.id ?? '', description: '', amount: 0, paymentMethod: 'Espèces', supplier: '', accountId: this.accounts()[0]?.id ?? '', isPaid: true }); }
  openRevenue(): void { this.revenueRequestId.set(crypto.randomUUID()); this.revenueDialog.set(true); this.error.set(''); this.revenueForm.reset({ movementDate: this.today, amount: 0, description: '', paymentMethod: 'Espèces', accountId: this.accounts()[0]?.id ?? '', reference: '' }); }
  openTransfer(): void { this.transferRequestId.set(crypto.randomUUID()); this.transferDialog.set(true); this.error.set(''); this.transferForm.reset({ date: this.today, sourceId: this.accounts()[0]?.id ?? '', destinationId: this.accounts().find((account) => account.id !== this.accounts()[0]?.id)?.id ?? '', amount: 0, description: 'Transfert interne' }); }
  async saveExpense(): Promise<void> {
    if (this.expenseForm.invalid || this.saving()) return;
    this.saving.set(true); this.error.set(''); const value = this.expenseForm.getRawValue();
    try { await this.operations.addExpense(value); this.expenseDialog.set(false); this.notice.set('Dépense enregistrée.'); await this.load(); }
    catch (error) { this.error.set(this.errorMessage(error)); } finally { this.saving.set(false); }
  }
  async saveRevenue(): Promise<void> {
    if (this.revenueForm.invalid || this.saving()) return;
    this.saving.set(true); this.error.set(''); const value = this.revenueForm.getRawValue();
    try { await this.operations.addManualRevenue({ amount: value.amount, description: value.description, paymentMethod: value.paymentMethod, accountId: value.accountId, reference: value.reference, movementDate: value.movementDate, requestId: this.revenueRequestId() }); this.revenueDialog.set(false); this.revenueRequestId.set(''); this.notice.set('Recette enregistrée dans le journal.'); await this.load(); }
    catch (error) { this.error.set(this.errorMessage(error)); } finally { this.saving.set(false); }
  }
  async saveTransfer(): Promise<void> {
    if (this.transferForm.invalid || this.saving()) return;
    const value = this.transferForm.getRawValue();
    if (value.sourceId === value.destinationId) { this.error.set('Les comptes source et destination doivent être différents.'); return; }
    this.saving.set(true); this.error.set('');
    try { await this.operations.addCashTransfer({ sourceId: value.sourceId, destinationId: value.destinationId, amount: value.amount, description: value.description, date: value.date, requestId: this.transferRequestId() }); this.transferDialog.set(false); this.transferRequestId.set(''); this.notice.set('Transfert interne enregistré, sans création de recette.'); await this.load(); }
    catch (error) { this.error.set(this.errorMessage(error)); } finally { this.saving.set(false); }
  }
  async addCategory(): Promise<void> {
    const name = this.newCategoryName().trim(); if (!name) return;
    this.saving.set(true); this.error.set('');
    try { await this.operations.addExpenseCategory(name); this.newCategoryName.set(''); await this.load(); this.notice.set('Catégorie ajoutée.'); }
    catch (error) { this.error.set(this.errorMessage(error)); } finally { this.saving.set(false); }
  }
  async downloadMonthlyPdf(): Promise<void> {
    await this.downloadPdf('Rapport mensuel de comptabilité', ['Mois', 'Recettes', 'Dépenses payées', 'Flux net'], this.monthlyReport().map((row) => [row.month, this.money(row.revenue), this.money(row.paid_expenses), this.money(row.net_cash_movement)]), 'rapport-mensuel-brainup');
  }
  async downloadCategoryPdf(): Promise<void> {
    await this.downloadPdf('Dépenses par catégorie', ['Catégorie', 'Montant payé', 'Nombre'], this.categoryReport().map((row) => [row.category, this.money(row.paid_amount), String(row.paid_count)]), 'depenses-par-categorie-brainup');
  }
  closeDialogs(): void { this.expenseDialog.set(false); this.revenueDialog.set(false); this.transferDialog.set(false); this.revenueRequestId.set(''); this.transferRequestId.set(''); this.error.set(''); }
  private async downloadPdf(title: string, headers: string[], rows: string[][], fileName: string): Promise<void> {
    try {
      const [{ default: pdfMake }, { default: virtualFileSystem }] = await Promise.all([import('pdfmake/build/pdfmake'), import('pdfmake/build/vfs_fonts')]);
      pdfMake.addVirtualFileSystem(virtualFileSystem as TVirtualFileSystem);
      const document: TDocumentDefinitions = { content: [{ text: 'BrainUp Innovation Academy', style: 'brand' }, { text: title, style: 'title' }, { text: `Édité le ${formatDateInTunis(this.today)}`, style: 'date' }, { table: { headerRows: 1, widths: headers.map(() => '*'), body: [headers.map((text) => ({ text, style: 'header' })), ...rows.map((row) => row.map((text) => ({ text })))] }, layout: 'lightHorizontalLines', margin: [0, 20, 0, 0] }], styles: { brand: { fontSize: 10, bold: true, color: '#0e8a96' }, title: { fontSize: 18, bold: true, color: '#24464c', margin: [0, 12, 0, 4] }, date: { fontSize: 9, color: '#65797b' }, header: { bold: true, color: '#ffffff', fillColor: '#0e8a96' } }, defaultStyle: { font: 'Roboto', fontSize: 9 } };
      pdfMake.createPdf(document).download(`${fileName}-${this.today}.pdf`);
    } catch (error) { this.error.set(this.errorMessage(error)); }
  }
  private money(value: number): string { return `${Number(value).toFixed(3)} DT`; }
  private errorMessage(error: unknown): string { return error instanceof Error ? error.message : 'Erreur Supabase. Vérifiez vos permissions puis réessayez.'; }
}