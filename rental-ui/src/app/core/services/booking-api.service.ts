import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Booking, BookingRequest } from '../models/booking.model';

@Injectable({ providedIn: 'root' })
export class BookingApiService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/bookings';

  getAll(): Observable<Booking[]> {
    return this.http.get<Booking[]>(this.endpoint);
  }

  getById(id: number): Observable<Booking> {
    return this.http.get<Booking>(`${this.endpoint}/${id}`);
  }

  create(request: BookingRequest): Observable<Booking> {
    return this.http.post<Booking>(this.endpoint, request);
  }

  update(id: number, request: BookingRequest): Observable<Booking> {
    return this.http.put<Booking>(`${this.endpoint}/${id}`, request);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }
}
