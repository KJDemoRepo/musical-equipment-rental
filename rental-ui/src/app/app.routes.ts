import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'equipment' },
  {
    path: 'equipment',
    loadComponent: () =>
      import('./equipment/equipment-list.component').then(
        (component) => component.EquipmentListComponent,
      ),
  },
  {
    path: 'equipment/new',
    loadComponent: () =>
      import('./equipment/equipment-form.component').then(
        (component) => component.EquipmentFormComponent,
      ),
  },
  {
    path: 'equipment/:id/edit',
    loadComponent: () =>
      import('./equipment/equipment-form.component').then(
        (component) => component.EquipmentFormComponent,
      ),
  },
  {
    path: 'bookings',
    loadComponent: () =>
      import('./bookings/booking-list.component').then(
        (component) => component.BookingListComponent,
      ),
  },
  {
    path: 'bookings/new',
    loadComponent: () =>
      import('./bookings/booking-form.component').then(
        (component) => component.BookingFormComponent,
      ),
  },
  {
    path: 'bookings/:id/edit',
    loadComponent: () =>
      import('./bookings/booking-form.component').then(
        (component) => component.BookingFormComponent,
      ),
  },
  { path: '**', redirectTo: 'equipment' },
];
