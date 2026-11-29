import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { finalize } from 'rxjs';
import { getApiErrorMessage } from '../core/api-error-message';
import { EquipmentRequest } from '../core/models/equipment.model';
import { EquipmentApiService } from '../core/services/equipment-api.service';
import { EquipmentStore } from './equipment.store';

@Component({
  selector: 'app-equipment-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
  ],
  template: `
    <div class="page-heading">
      <div>
        <h1>{{ isEditing ? 'Edit equipment' : 'Add equipment' }}</h1>
        <p class="subtitle">Enter the item details and its daily rental rate.</p>
      </div>
    </div>

    <mat-card class="form-card">
      <mat-progress-bar *ngIf="loading" mode="indeterminate" aria-label="Loading equipment" />
      <mat-card-content>
        <p class="error-message" *ngIf="errorMessage" role="alert">{{ errorMessage }}</p>

        <form [formGroup]="form" (ngSubmit)="save()" novalidate>
          <mat-form-field appearance="outline">
            <mat-label>Name</mat-label>
            <input matInput formControlName="name" maxlength="255" required />
            <mat-error *ngIf="form.controls.name.hasError('required')">
              Name is required.
            </mat-error>
            <mat-error *ngIf="form.controls.name.hasError('maxlength')">
              Name must be 255 characters or fewer.
            </mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Category</mat-label>
            <input matInput formControlName="category" maxlength="255" required />
            <mat-error *ngIf="form.controls.category.hasError('required')">
              Category is required.
            </mat-error>
            <mat-error *ngIf="form.controls.category.hasError('maxlength')">
              Category must be 255 characters or fewer.
            </mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Brand</mat-label>
            <input matInput formControlName="brand" maxlength="255" />
            <mat-error *ngIf="form.controls.brand.hasError('maxlength')">
              Brand must be 255 characters or fewer.
            </mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Daily rate</mat-label>
            <span matTextPrefix>$&nbsp;</span>
            <input
              matInput
              type="number"
              min="0.01"
              step="0.01"
              formControlName="dailyRate"
              required
            />
            <mat-error *ngIf="form.controls.dailyRate.hasError('required')">
              Daily rate is required.
            </mat-error>
            <mat-error *ngIf="form.controls.dailyRate.hasError('min')">
              Daily rate must be greater than zero.
            </mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" class="description-field">
            <mat-label>Description</mat-label>
            <textarea
              matInput
              formControlName="description"
              rows="4"
              maxlength="2000"
            ></textarea>
            <mat-hint align="end">
              {{ form.controls.description.value.length }}/2000
            </mat-hint>
            <mat-error *ngIf="form.controls.description.hasError('maxlength')">
              Description must be 2000 characters or fewer.
            </mat-error>
          </mat-form-field>

          <mat-card-actions align="end">
            <a mat-button routerLink="/equipment" [disabled]="saving">Cancel</a>
            <button
              mat-flat-button
              color="primary"
              type="submit"
              [disabled]="form.invalid || saving || loading || (isEditing && !equipmentLoaded)"
            >
              {{ saving ? 'Saving…' : isEditing ? 'Save changes' : 'Add equipment' }}
            </button>
          </mat-card-actions>
        </form>
      </mat-card-content>
    </mat-card>
  `,
  styleUrl: './equipment-form.component.scss',
})
export class EquipmentFormComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder).nonNullable;
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(EquipmentApiService);
  private readonly store = inject(EquipmentStore);

  private readonly routeId = this.route.snapshot.paramMap.get('id');
  readonly equipmentId =
    this.routeId === null ? null : this.parseEquipmentId(this.routeId);
  readonly isEditing = this.routeId !== null;

  readonly form = this.formBuilder.group({
    name: ['', [Validators.required, Validators.maxLength(255)]],
    category: ['', [Validators.required, Validators.maxLength(255)]],
    brand: ['', [Validators.maxLength(255)]],
    dailyRate: [0, [Validators.required, Validators.min(0.01)]],
    description: ['', [Validators.maxLength(2000)]],
  });

  loading = false;
  saving = false;
  equipmentLoaded = false;
  errorMessage: string | null = null;

  ngOnInit(): void {
    if (!this.isEditing) {
      return;
    }
    if (this.equipmentId === null) {
      this.errorMessage = 'Invalid equipment ID.';
      return;
    }

    this.loading = true;
    this.api
      .getById(this.equipmentId)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (equipment) => {
          this.form.patchValue({
            name: equipment.name,
            category: equipment.category,
            brand: equipment.brand ?? '',
            dailyRate: equipment.dailyRate,
            description: equipment.description ?? '',
          });
          this.equipmentLoaded = true;
        },
        error: (error: unknown) => {
          this.errorMessage = getApiErrorMessage(error);
        },
      });
  }

  save(): void {
    if (
      this.form.invalid ||
      this.saving ||
      (this.isEditing && (this.equipmentId === null || !this.equipmentLoaded))
    ) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    const request: EquipmentRequest = {
      ...values,
      brand: values.brand.trim() || null,
      description: values.description.trim() || null,
    };
    const saveRequest =
      this.equipmentId === null
        ? this.store.add(request)
        : this.store.update(this.equipmentId, request);

    this.errorMessage = null;
    this.saving = true;
    saveRequest.pipe(finalize(() => (this.saving = false))).subscribe({
      next: () => void this.router.navigate(['/equipment']),
      error: (error: unknown) => {
        this.errorMessage = getApiErrorMessage(error);
      },
    });
  }

  private parseEquipmentId(value: string): number | null {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
  }
}
