import { CommonModule, CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { Equipment } from '../core/models/equipment.model';
import { getApiErrorMessage } from '../core/api-error-message';
import { EquipmentStore } from './equipment.store';

@Component({
  selector: 'app-equipment-list',
  standalone: true,
  imports: [
    CommonModule,
    CurrencyPipe,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressBarModule,
    MatTableModule,
  ],
  template: `
    <div class="page-heading">
      <div>
        <h1>Equipment</h1>
        <p class="subtitle">Manage the instruments available for rental.</p>
      </div>
      <a mat-flat-button color="primary" routerLink="/equipment/new">
        <mat-icon>add</mat-icon>
        Add equipment
      </a>
    </div>

    <mat-progress-bar
      *ngIf="loading$ | async"
      mode="indeterminate"
      aria-label="Loading equipment"
    />

    <mat-card class="error-card" *ngIf="(errorMessage || (error$ | async)) as visibleError">
      <mat-card-content>{{ visibleError }}</mat-card-content>
    </mat-card>

    <mat-card class="table-card">
      <table
        mat-table
        [dataSource]="(items$ | async) ?? []"
        aria-label="Equipment inventory"
      >
        <ng-container matColumnDef="name">
          <th mat-header-cell *matHeaderCellDef>Name</th>
          <td mat-cell *matCellDef="let item">{{ item.name }}</td>
        </ng-container>

        <ng-container matColumnDef="category">
          <th mat-header-cell *matHeaderCellDef>Category</th>
          <td mat-cell *matCellDef="let item">{{ item.category }}</td>
        </ng-container>

        <ng-container matColumnDef="brand">
          <th mat-header-cell *matHeaderCellDef>Brand</th>
          <td mat-cell *matCellDef="let item">{{ item.brand || '—' }}</td>
        </ng-container>

        <ng-container matColumnDef="dailyRate">
          <th mat-header-cell *matHeaderCellDef>Daily rate</th>
          <td mat-cell *matCellDef="let item">{{ item.dailyRate | currency }}</td>
        </ng-container>

        <ng-container matColumnDef="description">
          <th mat-header-cell *matHeaderCellDef>Description</th>
          <td mat-cell *matCellDef="let item">{{ item.description || '—' }}</td>
        </ng-container>

        <ng-container matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef>
            <span class="visually-hidden">Actions</span>
          </th>
          <td mat-cell *matCellDef="let item" class="actions">
            <a
              mat-icon-button
              [routerLink]="['/equipment', item.id, 'edit']"
              [attr.aria-label]="'Edit ' + item.name"
            >
              <mat-icon>edit</mat-icon>
            </a>
            <button
              mat-icon-button
              type="button"
              color="warn"
              [attr.aria-label]="'Delete ' + item.name"
              (click)="remove(item)"
            >
              <mat-icon>delete</mat-icon>
            </button>
          </td>
        </ng-container>

        <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
        <tr mat-row *matRowDef="let row; columns: displayedColumns"></tr>
      </table>

      <mat-card-content
        class="empty-state"
        *ngIf="(items$ | async)?.length === 0 && !(loading$ | async)"
      >
        <mat-icon aria-hidden="true">piano</mat-icon>
        <p>No equipment has been added yet.</p>
        <a mat-stroked-button routerLink="/equipment/new">Add your first item</a>
      </mat-card-content>
    </mat-card>
  `,
  styleUrl: './equipment-list.component.scss',
})
export class EquipmentListComponent implements OnInit {
  private readonly store = inject(EquipmentStore);
  readonly items$ = this.store.items$;
  readonly loading$ = this.store.loading$;
  readonly error$ = this.store.error$;
  readonly displayedColumns = [
    'name',
    'category',
    'brand',
    'dailyRate',
    'description',
    'actions',
  ];
  errorMessage: string | null = null;

  ngOnInit(): void {
    this.store.load();
  }

  remove(item: Equipment): void {
    if (!window.confirm(`Delete "${item.name}"?`)) {
      return;
    }

    this.errorMessage = null;
    this.store.remove(item.id).subscribe({
      error: (error: unknown) => {
        this.errorMessage = getApiErrorMessage(error);
      },
    });
  }
}
