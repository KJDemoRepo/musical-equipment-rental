import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, EMPTY, Observable, catchError, finalize, tap } from 'rxjs';
import { getApiErrorMessage } from '../core/api-error-message';
import { Equipment, EquipmentRequest } from '../core/models/equipment.model';
import { EquipmentApiService } from '../core/services/equipment-api.service';

@Injectable({ providedIn: 'root' })
export class EquipmentStore {
  private readonly api = inject(EquipmentApiService);
  private readonly _items = new BehaviorSubject<Equipment[]>([]);
  private readonly _loading = new BehaviorSubject(false);
  private readonly _error = new BehaviorSubject<string | null>(null);

  readonly items$ = this._items.asObservable();
  readonly loading$ = this._loading.asObservable();
  readonly error$ = this._error.asObservable();

  load(): void {
    this._loading.next(true);
    this._error.next(null);
    this.api
      .getAll()
      .pipe(
        tap((items) => this._items.next(items)),
        catchError((error: unknown) => {
          this._error.next(getApiErrorMessage(error));
          return EMPTY;
        }),
        finalize(() => this._loading.next(false)),
      )
      .subscribe();
  }

  add(request: EquipmentRequest): Observable<Equipment> {
    this._error.next(null);
    return this.api.create(request).pipe(
      tap((created) => this._items.next([...this._items.value, created])),
      this.trackError(),
    );
  }

  update(id: number, request: EquipmentRequest): Observable<Equipment> {
    this._error.next(null);
    return this.api.update(id, request).pipe(
      tap((updated) =>
        this._items.next(this._items.value.map((item) => (item.id === id ? updated : item))),
      ),
      this.trackError(),
    );
  }

  remove(id: number): Observable<void> {
    this._error.next(null);
    return this.api.delete(id).pipe(
      tap(() => this._items.next(this._items.value.filter((item) => item.id !== id))),
      this.trackError(),
    );
  }

  private trackError<T>() {
    return tap<T>({
      error: (error: unknown) => this._error.next(getApiErrorMessage(error)),
    });
  }
}
