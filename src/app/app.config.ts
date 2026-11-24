import { ApplicationConfig, importProvidersFrom, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { ArrowRight, Bell, BookOpen, CalendarCheck, CalendarDays, ChartNoAxesColumnIncreasing, ChevronLeft, ChevronRight, Clock3, CreditCard, Download, GraduationCap, LayoutDashboard, LockKeyhole, LogOut, PhoneCall, ReceiptText, ScrollText, Settings, UsersRound, WalletCards } from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    importProvidersFrom(LucideAngularModule.pick({ ArrowRight, Bell, BookOpen, CalendarCheck, CalendarDays, ChartNoAxesColumnIncreasing, ChevronLeft, ChevronRight, Clock3, CreditCard, Download, GraduationCap, LayoutDashboard, LockKeyhole, LogOut, PhoneCall, ReceiptText, ScrollText, Settings, UsersRound, WalletCards }))
  ]
};
