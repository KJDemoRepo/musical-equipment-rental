import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Location } from '../models/location.model';

@Injectable({ providedIn: 'root' })
export class LocationApiService {
  private readonly http = inject(HttpClient);

  lookup(postalCode: string): Observable<Location> {
    return this.http.get<Location>(
      `/api/locations/${encodeURIComponent(postalCode)}`,
    );
  }
}
