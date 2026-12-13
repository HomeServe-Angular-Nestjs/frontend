import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface IMobileNavItem {
  label: string;
  icon: string;
  route: string | string[];
  exact?: boolean;
}

@Component({
  selector: 'app-provider-mobile-bottom-nav',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './mobile-bottom-nav.component.html',
})
export class ProviderMobileBottomNavComponent {
  @Input() items: IMobileNavItem[] = [
    { label: 'Dashboard', icon: 'fas fa-tachometer-alt', route: '/provider/dashboard', exact: true },
    { label: 'Bookings', icon: 'fas fa-calendar-check', route: '/provider/bookings' },
    { label: 'Services', icon: 'fas fa-layer-group', route: '/provider/manage-services' },
    { label: 'Availability', icon: 'fas fa-calendar-days', route: '/provider/availability' },
  ];
}
