import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { httpErrorInterceptor } from './http-error.interceptor';
import { SnackbarService } from '../shared/snackbar.service';

describe('httpErrorInterceptor', () => {
  let http: HttpClient;
  let httpTestingController: HttpTestingController;
  let snackbar: jasmine.SpyObj<SnackbarService>;

  beforeEach(() => {
    snackbar = jasmine.createSpyObj<SnackbarService>('SnackbarService', ['showError']);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([httpErrorInterceptor])),
        provideHttpClientTesting(),
        { provide: SnackbarService, useValue: snackbar },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('shows the backend message and rethrows the HTTP error', () => {
    let receivedError: unknown;
    http.get('/api/bookings').subscribe({
      error: (error: unknown) => {
        receivedError = error;
      },
    });

    httpTestingController.expectOne('/api/bookings').flush(
      {
        timestamp: '2026-11-29T10:15:30',
        status: 409,
        error: 'Conflict',
        message: 'Equipment already booked for these dates',
        fieldErrors: null,
      },
      { status: 409, statusText: 'Conflict' },
    );

    expect(snackbar.showError).toHaveBeenCalledWith(
      'Equipment already booked for these dates',
    );
    expect(receivedError).toBeInstanceOf(HttpErrorResponse);
  });
});
