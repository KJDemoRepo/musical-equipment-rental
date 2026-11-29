import { CommonModule, CurrencyPipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatNativeDateModule } from '@angular/material/core';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import {
  EMPTY,
  catchError,
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  finalize,
  map,
  startWith,
  switchMap,
} from 'rxjs';
import { getApiErrorMessage } from '../core/api-error-message';
import { BookingRequest } from '../core/models/booking.model';
import { Location } from '../core/models/location.model';
import { BookingApiService } from '../core/services/booking-api.service';
import { LocationApiService } from '../core/services/location-api.service';
import { EquipmentApiService } from '../core/services/equipment-api.service';
import { BookingStore } from './booking.store';
import { EquipmentStore } from '../equipment/equipment.store';

@Component({
  selector: 'app-booking-form',
  standalone: true,
  imports: [
    CommonModule,
    CurrencyPipe,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatNativeDateModule,
    MatProgressBarModule,
    MatSelectModule,
  ],
  template: `
    <div class="page-heading">
      <div>
        <h1>{{ isEditing ? 'Edit booking' : 'Create booking' }}</h1>
        <p class="subtitle">Choose equipment, dates, and provide customer details.</p>
      </div>
    </div>

    <mat-card class="form-card">
      <mat-progress-bar
        *ngIf="loading || (equipmentLoading$ | async)"
        mode="indeterminate"
        aria-label="Loading booking data"
      />
      <mat-card-content>
        <p class="error-message" *ngIf="errorMessage" role="alert">{{ errorMessage }}</p>
        <p class="error-message" *ngIf="equipmentError$ | async as equipmentError" role="alert">
          {{ equipmentError }}
        </p>

        <form [formGroup]="form" (ngSubmit)="save()" novalidate>
          <div class="form-grid">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Equipment</mat-label>
              <mat-select formControlName="equipmentId" required>
                <mat-option *ngFor="let item of equipment$ | async" [value]="item.id">
                  {{ item.name }} ({{ item.category }}) — {{ item.dailyRate | currency }}/day
                </mat-option>
              </mat-select>
              <mat-error *ngIf="form.controls.equipmentId.hasError('required')">
                Select equipment.
              </mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Customer name</mat-label>
              <input matInput formControlName="customerName" maxlength="255" required />
              <mat-error *ngIf="form.controls.customerName.hasError('required')">
                Customer name is required.
              </mat-error>
              <mat-error *ngIf="form.controls.customerName.hasError('maxlength')">
                Name must be 255 characters or fewer.
              </mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Customer email</mat-label>
              <input matInput type="email" formControlName="customerEmail" maxlength="320" required />
              <mat-error *ngIf="form.controls.customerEmail.hasError('required')">
                Customer email is required.
              </mat-error>
              <mat-error *ngIf="form.controls.customerEmail.hasError('email')">
                Enter a valid email address.
              </mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Rental dates</mat-label>
              <mat-date-range-input [rangePicker]="datePicker" [min]="minDate">
                <input matStartDate formControlName="startDate" placeholder="Start date" />
                <input matEndDate formControlName="endDate" placeholder="End date" />
              </mat-date-range-input>
              <mat-datepicker-toggle matIconSuffix [for]="datePicker" />
              <mat-date-range-picker #datePicker />
              <mat-error *ngIf="form.controls.startDate.hasError('required')">
                Choose a start date.
              </mat-error>
              <mat-error *ngIf="form.controls.endDate.hasError('required')">
                Choose an end date.
              </mat-error>
              <mat-error *ngIf="dateRangeInvalid">
                End date must be on or after the start date.
              </mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>US postal code</mat-label>
              <input
                matInput
                formControlName="postalCode"
                inputmode="numeric"
                autocomplete="postal-code"
                maxlength="5"
              />
              <mat-hint>Enter 5 digits to look up city and state.</mat-hint>
              <mat-error *ngIf="form.controls.postalCode.hasError('pattern')">
                Postal code must contain 5 digits.
              </mat-error>
            </mat-form-field>

            <div class="location-status full-width" aria-live="polite">
              <span *ngIf="locationLoading">Looking up postal code…</span>
              <span class="lookup-error" *ngIf="postalLookupError">
                {{ postalLookupError }} Booking can still be submitted.
              </span>
              <span *ngIf="location && !locationLoading">
                <mat-icon aria-hidden="true">location_on</mat-icon>
                {{ location.city }}, {{ location.state }}
              </span>
            </div>

            <mat-card class="estimate-card full-width">
              <mat-card-content>
                <span>Estimated total (end date inclusive)</span>
                <strong *ngIf="estimatedCost$ | async as estimate; else noEstimate">
                  {{ estimate | currency }}
                </strong>
                <ng-template #noEstimate>
                  <strong *ngIf="dateRangeInvalid; else chooseDates" class="estimate-error">
                    Check the rental dates
                  </strong>
                  <ng-template #chooseDates>
                    <strong class="muted">Select equipment and dates</strong>
                  </ng-template>
                </ng-template>
              </mat-card-content>
            </mat-card>
          </div>

          <mat-card-actions align="end">
            <a mat-button routerLink="/bookings" [disabled]="saving">Cancel</a>
            <button
              mat-flat-button
              color="primary"
              type="submit"
              [disabled]="form.invalid || dateRangeInvalid || saving || loading || (isEditing && !bookingLoaded)"
            >
              {{ saving ? 'Saving…' : isEditing ? 'Save changes' : 'Create booking' }}
            </button>
          </mat-card-actions>
        </form>
      </mat-card-content>
    </mat-card>
  `,
  styleUrl: './booking-form.component.scss',
})
export class BookingFormComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly equipmentApi = inject(EquipmentApiService);
  private readonly bookingApi = inject(BookingApiService);
  private readonly locationApi = inject(LocationApiService);
  private readonly equipmentStore = inject(EquipmentStore);
  private readonly bookingStore = inject(BookingStore);

  private readonly routeId = this.route.snapshot.paramMap.get('id');
  readonly bookingId = this.routeId === null ? null : this.parseBookingId(this.routeId);
  readonly isEditing = this.routeId !== null;
  readonly equipment$ = this.equipmentStore.items$;
  readonly equipmentLoading$ = this.equipmentStore.loading$;
  readonly equipmentError$ = this.equipmentStore.error$;
  readonly minDate = this.getToday();

  readonly form = this.formBuilder.group({
    equipmentId: this.formBuilder.control<number | null>(null, Validators.required),
    customerName: this.formBuilder.nonNullable.control('', [
      Validators.required,
      Validators.maxLength(255),
    ]),
    customerEmail: this.formBuilder.nonNullable.control('', [
      Validators.required,
      Validators.email,
      Validators.maxLength(320),
    ]),
    postalCode: this.formBuilder.nonNullable.control('', Validators.pattern(/^\d{5}$/)),
    startDate: this.formBuilder.control<Date | null>(null, Validators.required),
    endDate: this.formBuilder.control<Date | null>(null, Validators.required),
  });

  readonly estimatedCost$ = combineLatest([
    this.equipment$,
    this.form.controls.equipmentId.valueChanges.pipe(
      startWith(this.form.controls.equipmentId.value),
    ),
    this.form.controls.startDate.valueChanges.pipe(
      startWith(this.form.controls.startDate.value),
    ),
    this.form.controls.endDate.valueChanges.pipe(
      startWith(this.form.controls.endDate.value),
    ),
  ]).pipe(
    map(([equipment, equipmentId, startDate, endDate]) => {
      const selected = equipment.find((item) => item.id === equipmentId);
      if (!selected || !startDate || !endDate || endDate < startDate) {
        return null;
      }

      const start = Date.UTC(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
      const end = Date.UTC(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
      const days = Math.floor((end - start) / 86_400_000) + 1;
      return selected.dailyRate * days;
    }),
  );

  location: Location | null = null;
  locationLoading = false;
  postalLookupError: string | null = null;
  loading = false;
  saving = false;
  bookingLoaded = false;
  errorMessage: string | null = null;

  get dateRangeInvalid(): boolean {
    const startDate = this.form.controls.startDate.value;
    const endDate = this.form.controls.endDate.value;
    return startDate !== null && endDate !== null && endDate < startDate;
  }

  ngOnInit(): void {
    this.equipmentStore.load();
    this.configurePostalAutofill();

    if (this.isEditing) {
      if (this.bookingId === null) {
        this.errorMessage = 'Invalid booking ID.';
      } else {
        this.loadBooking(this.bookingId);
      }
    }
  }

  save(): void {
    if (
      this.form.invalid ||
      this.dateRangeInvalid ||
      this.saving ||
      (this.isEditing && (this.bookingId === null || !this.bookingLoaded))
    ) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    if (
      values.equipmentId === null ||
      values.startDate === null ||
      values.endDate === null
    ) {
      this.form.markAllAsTouched();
      return;
    }

    const request: BookingRequest = {
      equipmentId: values.equipmentId,
      customerName: values.customerName.trim(),
      customerEmail: values.customerEmail.trim(),
      postalCode: values.postalCode.trim() || null,
      city: this.location?.city ?? null,
      state: this.location?.state ?? null,
      startDate: this.toLocalDate(values.startDate),
      endDate: this.toLocalDate(values.endDate),
    };
    const saveRequest =
      this.bookingId === null
        ? this.bookingStore.add(request)
        : this.bookingStore.update(this.bookingId, request);

    this.errorMessage = null;
    this.saving = true;
    saveRequest.pipe(finalize(() => (this.saving = false))).subscribe({
      next: () => void this.router.navigate(['/bookings']),
      error: (error: unknown) => {
        this.errorMessage = getApiErrorMessage(error);
      },
    });
  }

  private configurePostalAutofill(): void {
    this.form.controls.postalCode.valueChanges
      .pipe(
        debounceTime(350),
        distinctUntilChanged(),
        switchMap((value) => {
          const postalCode = value.trim();
          this.location = null;
          this.postalLookupError = null;
          this.locationLoading = false;

          if (!/^\d{5}$/.test(postalCode)) {
            return EMPTY;
          }

          this.locationLoading = true;
          return this.locationApi.lookup(postalCode).pipe(
            catchError((error: unknown) => {
              this.postalLookupError = getApiErrorMessage(error);
              return EMPTY;
            }),
            finalize(() => (this.locationLoading = false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((location) => {
        this.location = location;
      });
  }

  private loadBooking(id: number): void {
    this.loading = true;
    this.bookingApi
      .getById(id)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (booking) => {
          this.location =
            booking.postalCode && booking.city && booking.state
              ? {
                  postalCode: booking.postalCode,
                  city: booking.city,
                  state: booking.state,
                }
              : null;
          this.form.patchValue(
            {
              equipmentId: booking.equipmentId,
              customerName: booking.customerName,
              customerEmail: booking.customerEmail,
              postalCode: booking.postalCode ?? '',
              startDate: this.parseLocalDate(booking.startDate),
              endDate: this.parseLocalDate(booking.endDate),
            },
            { emitEvent: false },
          );
          this.bookingLoaded = true;
        },
        error: (error: unknown) => {
          this.errorMessage = getApiErrorMessage(error);
        },
      });
  }

  private parseBookingId(value: string): number | null {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
  }

  private getToday(): Date {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
  }

  private parseLocalDate(value: string): Date {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
  }

  private toLocalDate(value: Date): string {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
