import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BookingStore } from './booking.store';

@Component({
  selector: 'app-booking-list',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, DatePipe, RouterLink],
  template: `
    <div class="page-heading">
      <h1>Bookings</h1>
      <a class="button" routerLink="/bookings/new">Create booking</a>
    </div>

    <p *ngIf="loading$ | async">Loading bookings…</p>
    <p class="error-message" *ngIf="error$ | async as error">{{ error }}</p>

    <table class="data-table" *ngIf="items$ | async as items">
      <thead>
        <tr>
          <th>Customer</th>
          <th>Equipment ID</th>
          <th>Dates</th>
          <th>Total</th>
          <th>Location</th>
        </tr>
      </thead>
      <tbody>
        <tr *ngFor="let booking of items">
          <td>{{ booking.customerName }}<br /><span class="muted">{{ booking.customerEmail }}</span></td>
          <td>{{ booking.equipmentId }}</td>
          <td>{{ booking.startDate | date }} – {{ booking.endDate | date }}</td>
          <td>{{ booking.totalCost | currency }}</td>
          <td>{{ booking.city || '—' }}<span *ngIf="booking.state">, {{ booking.state }}</span></td>
        </tr>
        <tr *ngIf="items.length === 0 && !(loading$ | async)">
          <td colspan="5" class="muted">No bookings have been made.</td>
        </tr>
      </tbody>
    </table>
  `,
})
export class BookingListComponent implements OnInit {
  private readonly store = inject(BookingStore);
  readonly items$ = this.store.items$;
  readonly loading$ = this.store.loading$;
  readonly error$ = this.store.error$;

  ngOnInit(): void {
    this.store.load();
  }
}
