import { Directive, Input, OnChanges, SimpleChanges, TemplateRef, ViewContainerRef } from '@angular/core';
import { SupabaseAuthService } from './supabase-auth.service';
import { hasModulePermission, PermissionAction } from './permission-check';

@Directive({ selector: '[appCan]', standalone: true })
export class PermissionDirective implements OnChanges {
  @Input() appCan = '';
  private revision = 0;
  constructor(private readonly template: TemplateRef<unknown>, private readonly container: ViewContainerRef, private readonly auth: SupabaseAuthService) {}
  ngOnChanges(_changes: SimpleChanges): void { void this.refresh(); }
  private async refresh(): Promise<void> {
    const revision = ++this.revision;
    const [module, action = 'view'] = this.appCan.split(':');
    try {
      const profile = await this.auth.getProfile();
      if (revision !== this.revision) return;
      const allowed = hasModulePermission(profile, module, action as PermissionAction);
      this.container.clear();
      if (allowed) this.container.createEmbeddedView(this.template);
    } catch { if (revision === this.revision) this.container.clear(); }
  }
}
