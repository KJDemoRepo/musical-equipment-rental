import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, EMPTY, Observable, catchError, finalize, tap } from 'rxjs';
import { getApiErrorMessage } from '../core/api-error-message';
import { Booking, BookingRequest } from '../core/models/booking.model';
import { BookingApiService } from '../core/services/booking-api.service';

@Injectable({ providedIn: 'root' })
export class BookingStore {
  private readonly api = inject(BookingApiService);
  private readonly _items = new BehaviorSubject<Booking[]>([]);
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

  add(request: BookingRequest): Observable<Booking> {
    this._error.next(null);
    return this.api.create(request).pipe(
      tap((created) => this._items.next([...this._items.value, created])),
      this.trackError(),
    );
  }

  update(id: number, request: BookingRequest): Observable<Booking> {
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
