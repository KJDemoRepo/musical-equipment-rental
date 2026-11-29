import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Equipment, EquipmentRequest } from '../models/equipment.model';

@Injectable({ providedIn: 'root' })
export class EquipmentApiService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/equipment';

  getAll(): Observable<Equipment[]> {
    return this.http.get<Equipment[]>(this.endpoint);
  }

  getById(id: number): Observable<Equipment> {
    return this.http.get<Equipment>(`${this.endpoint}/${id}`);
  }

  create(request: EquipmentRequest): Observable<Equipment> {
    return this.http.post<Equipment>(this.endpoint, request);
  }

  update(id: number, request: EquipmentRequest): Observable<Equipment> {
    return this.http.put<Equipment>(`${this.endpoint}/${id}`, request);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }
}
