# Musical Equipment Rental Management: Project Guide

A full-stack app to manage musical equipment and rental bookings.

- **Frontend:** Angular 18+ with RxJS
- **Backend:** Java + Spring Boot REST API
- **Database:** H2 (embedded) or MySQL/PostgreSQL
- **External call:** `RestTemplate` service for postal-code lookup

---

## 1. Architecture

```
Angular 18 (standalone components, RxJS)
        │  HTTP/JSON
        ▼
Spring Boot 3 REST API ──JPA──► H2 / PostgreSQL
        │
        └─ RestTemplate ──► https://api.zippopotam.us (postal lookup)
```

**Stack:** Angular 18+, Angular Material (UI), Java 17+, Spring Boot 3.x (Web, Data JPA, Validation), H2, JUnit 5 + Mockito, Maven.

---

## 2. Data Model

**Equipment**

| Field | Type |
|---|---|
| id | Long (PK) |
| name | String |
| category | String |
| brand | String |
| dailyRate | BigDecimal |
| description | String |

**Booking**

| Field | Type |
|---|---|
| id | Long (PK) |
| equipment_id | FK to Equipment (many-to-one) |
| customerName | String |
| customerEmail | String |
| postalCode | String |
| city / state | String (optional, filled from lookup) |
| startDate | LocalDate |
| endDate | LocalDate |
| totalCost | BigDecimal |

**Relationship:** one Equipment has many Bookings. Use `@ManyToOne(fetch = LAZY)` on Booking and **do not** cascade deletes from Equipment.

---

## 3. Build Order

| Phase | Work |
|---|---|
| 1 | Generate Spring Boot project, configure H2, create entities and repositories |
| 2 | Equipment CRUD (controller, service, DTOs, validation) |
| 3 | Booking CRUD with overlap check, cost calculation, `@Transactional` |
| 4 | Global exception handler |
| 5 | Postal-code lookup service with RestTemplate |
| 6 | Backend unit tests |
| 7 | Angular app: services, state stores, screens |
| 8 | Polish: error toasts, loading states, README |

---

## 4. Backend

### 4.1 Package layout

```
com.example.rental
 ├─ RentalApplication.java   (main class, root package)
 ├─ controller   (EquipmentController, BookingController, LocationController)
 ├─ service      (EquipmentService, BookingService, LocationService)
 ├─ repository   (EquipmentRepository, BookingRepository)
 ├─ entity       (Equipment, Booking)
 ├─ dto          (BookingRequest, EquipmentRequest, LocationDto, ...)
 ├─ exception    (custom exceptions + GlobalExceptionHandler)
 └─ config       (RestTemplateConfig, CorsConfig)
```

**Main class** (`backend/src/main/java/com/example/rental/RentalApplication.java`):

```java
package com.example.rental;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class RentalApplication {
  public static void main(String[] args) {
    SpringApplication.run(RentalApplication.class, args);
  }
}
```

It must sit in the **root package** (`com.example.rental`) so Spring's component scan finds everything in the sub-packages (`controller`, `service`, `repository`, `entity`, `config`). If you put it in a sub-package, your controllers and services won't be detected. Spring Boot auto-configures transactions, JPA, and H2, so no extra annotations are needed. If you generate the project with Spring Initializr, this class is created for you.

The test class `RentalApplicationTests` that Initializr also generates lives in `backend/src/test/java/com/example/rental/`.

### 4.2 REST endpoints

| Method | Path | Purpose |
|---|---|---|
| GET / POST | `/api/equipment` | List / create |
| GET / PUT / DELETE | `/api/equipment/{id}` | Read / update / delete |
| GET / POST | `/api/bookings` | List / create |
| GET / PUT / DELETE | `/api/bookings/{id}` | Read / update / delete |
| GET (planned) | `/api/equipment/{id}/bookings` | Bookings for one item; not implemented yet |
| GET | `/api/locations/{postalCode}` | External postal-code lookup |

### 4.3 Validation (DTO)

```java
public record BookingRequest(
    @NotNull Long equipmentId,
    @NotBlank String customerName,
    @Email @NotBlank String customerEmail,
    @Pattern(regexp = "\\d{5}") String postalCode,
    @Size(max = 255) String city,
    @Size(max = 255) String state,
    @NotNull @FutureOrPresent LocalDate startDate,
    @NotNull LocalDate endDate) {}
```

- Use `@Valid` on controller parameters.
- Add a service-level check that `endDate >= startDate`.

### 4.4 Overlap query

Two ranges overlap when `existing.start <= new.end AND existing.end >= new.start`. Exclude the booking's own ID on update.

```java
@Query("""
  SELECT COUNT(b) > 0 FROM Booking b
  WHERE b.equipment.id = :equipmentId
    AND (:excludeId IS NULL OR b.id <> :excludeId)
    AND b.startDate <= :end AND b.endDate >= :start
""")
boolean existsOverlap(@Param("equipmentId") Long equipmentId,
                      @Param("start") LocalDate start,
                      @Param("end") LocalDate end,
                      @Param("excludeId") Long excludeId);
```

### 4.5 Booking service (cost, overlap, transaction)

```java
@Service
@RequiredArgsConstructor
public class BookingService {
  private final BookingRepository bookings;
  private final EquipmentRepository equipment;

  @Transactional
  public Booking create(BookingRequest r) {
    Equipment e = equipment.findById(r.equipmentId())
        .orElseThrow(() -> new ResourceNotFoundException("Equipment not found"));
    validateDates(r.startDate(), r.endDate());
    if (bookings.existsOverlap(e.getId(), r.startDate(), r.endDate(), null))
      throw new BookingConflictException("Equipment already booked for these dates");
    Booking b = new Booking();
    // map fields...
    b.setTotalCost(calculateCost(e.getDailyRate(), r.startDate(), r.endDate()));
    return bookings.save(b);
  }

  public BigDecimal calculateCost(BigDecimal rate, LocalDate s, LocalDate e) {
    long days = ChronoUnit.DAYS.between(s, e) + 1;   // inclusive
    return rate.multiply(BigDecimal.valueOf(days));
  }
}
```

**Notes**

- Decide whether the end date is inclusive and document it in the README.
- Mark every write method `@Transactional`; use `@Transactional(readOnly = true)` for reads.
- The update method must call `existsOverlap` with the booking's own ID as `excludeId`.

### 4.6 Equipment deletion restriction

Block deletion when the item has bookings. You may restrict this to future or active bookings only, but state the rule in the README.

```java
@Transactional
public void delete(Long id) {
  if (!equipment.existsById(id)) throw new ResourceNotFoundException("Equipment not found");
  if (bookings.existsByEquipmentId(id))
    throw new EquipmentInUseException("Cannot delete equipment with existing bookings");
  equipment.deleteById(id);
}
```

### 4.7 Centralized exception handling

One `@RestControllerAdvice` class handles everything:

| Exception | HTTP status |
|---|---|
| `ResourceNotFoundException` | 404 |
| `BookingConflictException`, `EquipmentInUseException` | 409 |
| `MethodArgumentNotValidException` | 400 (with field errors map) |
| `InvalidBookingDatesException` | 400 |
| `ExternalServiceException` | 503 |
| `Exception` (fallback) | 500 (generic message) |

```java
@RestControllerAdvice
public class GlobalExceptionHandler {

  @ExceptionHandler(ResourceNotFoundException.class)
  public ResponseEntity<ApiError> notFound(ResourceNotFoundException ex) {
    return build(HttpStatus.NOT_FOUND, ex.getMessage(), null);
  }

  @ExceptionHandler({BookingConflictException.class, EquipmentInUseException.class})
  public ResponseEntity<ApiError> conflict(RuntimeException ex) {
    return build(HttpStatus.CONFLICT, ex.getMessage(), null);
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  public ResponseEntity<ApiError> invalid(MethodArgumentNotValidException ex) {
    Map<String, String> fields = new HashMap<>();
    ex.getBindingResult().getFieldErrors()
      .forEach(f -> fields.put(f.getField(), f.getDefaultMessage()));
    return build(HttpStatus.BAD_REQUEST, "Validation failed", fields);
  }

  @ExceptionHandler(InvalidBookingDatesException.class)
  public ResponseEntity<ApiError> invalidBookingDates(InvalidBookingDatesException ex) {
    return build(HttpStatus.BAD_REQUEST, ex.getMessage(), null);
  }

  @ExceptionHandler(ExternalServiceException.class)
  public ResponseEntity<ApiError> external(ExternalServiceException ex) {
    return build(HttpStatus.SERVICE_UNAVAILABLE, ex.getMessage(), null);
  }

  @ExceptionHandler(Exception.class)
  public ResponseEntity<ApiError> generic(Exception ex) {
    return build(HttpStatus.INTERNAL_SERVER_ERROR, "Unexpected error", null);
  }
}
```

**Consistent error body:**

```json
{
  "timestamp": "2026-11-29T10:15:30",
  "status": 409,
  "error": "Conflict",
  "message": "Equipment already booked for these dates",
  "fieldErrors": null
}
```

### 4.8 RestTemplate location lookup

**Public endpoint (no API key):** `GET https://api.zippopotam.us/us/{postalCode}`

```java
@Configuration
public class RestTemplateConfig {
  @Bean
  RestTemplate restTemplate(RestTemplateBuilder b) {
    return b.setConnectTimeout(Duration.ofSeconds(3))
            .setReadTimeout(Duration.ofSeconds(3))
            .build();
  }
}

@Service
@RequiredArgsConstructor
public class LocationService {
  private final RestTemplate restTemplate;

  public LocationDto lookup(String postalCode) {
    try {
      var res = restTemplate.getForObject(
          "https://api.zippopotam.us/us/{zip}", ZippoResponse.class, postalCode);
      var p = res.places().get(0);
      return new LocationDto(postalCode, p.placeName(), p.stateAbbreviation());
    } catch (HttpClientErrorException.NotFound e) {
      throw new ResourceNotFoundException("Postal code not found");
    } catch (RestClientException e) {
      throw new ExternalServiceException("Location service unavailable");
    }
  }
}
```

Treat a null response, an empty `places` list, or a place without city/state data as an upstream failure and map it to `ExternalServiceException`; do not let an incomplete response appear as a successful lookup.

**Document in the README:**

- Request: `GET /api/locations/{postalCode}`
- Sample response: `{ "postalCode": "17055", "city": "Mechanicsburg", "state": "PA" }`
- Errors: `404` (postal code not found), `503` (external service down or timed out)

**Graceful failure:** a booking must still succeed if the lookup fails. Treat city/state as optional.

### 4.9 Controllers

Controllers stay thin: validate input with `@Valid`, call the service, return the right status code. All business rules and error mapping live in the services and `GlobalExceptionHandler`.

**Supporting DTOs** (return DTOs, not entities, to avoid lazy-loading and JSON recursion problems):

```java
public record EquipmentRequest(
    @NotBlank String name,
    @NotBlank String category,
    String brand,
    @NotNull @DecimalMin("0.01") BigDecimal dailyRate,
    String description) {}

public record EquipmentResponse(
    Long id, String name, String category, String brand,
    BigDecimal dailyRate, String description) {}

public record BookingResponse(
    Long id, Long equipmentId, String customerName, String customerEmail,
    String postalCode, String city, String state,
    LocalDate startDate, LocalDate endDate, BigDecimal totalCost) {}

public record LocationDto(String postalCode, String city, String state) {}
```

**EquipmentController**

```java
@RestController
@RequestMapping("/api/equipment")
@RequiredArgsConstructor
public class EquipmentController {

  private final EquipmentService equipmentService;

  @GetMapping
  public List<EquipmentResponse> getAll() {
    return equipmentService.findAll();
  }

  @GetMapping("/{id}")
  public EquipmentResponse getById(@PathVariable Long id) {
    return equipmentService.findById(id);
  }

  @PostMapping
  public ResponseEntity<EquipmentResponse> create(@Valid @RequestBody EquipmentRequest request) {
    EquipmentResponse created = equipmentService.create(request);
    URI location = URI.create("/api/equipment/" + created.id());
    return ResponseEntity.created(location).body(created);       // 201
  }

  @PutMapping("/{id}")
  public EquipmentResponse update(@PathVariable Long id,
                                  @Valid @RequestBody EquipmentRequest request) {
    return equipmentService.update(id, request);
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)                          // 204
  public void delete(@PathVariable Long id) {
    equipmentService.delete(id);                                  // may throw EquipmentInUseException -> 409
  }
}
```

**BookingController**

```java
@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
public class BookingController {

  private final BookingService bookingService;

  @GetMapping
  public List<BookingResponse> getAll() {
    return bookingService.findAll();
  }

  @GetMapping("/{id}")
  public BookingResponse getById(@PathVariable Long id) {
    return bookingService.findById(id);
  }

  @PostMapping
  public ResponseEntity<BookingResponse> create(@Valid @RequestBody BookingRequest request) {
    BookingResponse created = bookingService.create(request);
    return ResponseEntity.created(URI.create("/api/bookings/" + created.id())).body(created);
  }

  @PutMapping("/{id}")
  public BookingResponse update(@PathVariable Long id,
                                @Valid @RequestBody BookingRequest request) {
    return bookingService.update(id, request);                    // overlap check excludes this booking
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void delete(@PathVariable Long id) {
    bookingService.delete(id);
  }
}
```

**LocationController**

```java
@RestController
@RequestMapping("/api/locations")
@RequiredArgsConstructor
public class LocationController {

  private final LocationService locationService;

  @GetMapping("/{postalCode}")
  public LocationDto lookup(@PathVariable String postalCode) {
    return locationService.lookup(postalCode);                    // 404 or 503 via GlobalExceptionHandler
  }
}
```

**Service methods the controllers expect**

| Service | Methods |
|---|---|
| `EquipmentService` | `findAll()`, `findById(id)`, `create(req)`, `update(id, req)`, `delete(id)` |
| `BookingService` | `findAll()`, `findById(id)`, `create(req)`, `update(id, req)`, `delete(id)` |
| `LocationService` | `lookup(postalCode)` |

Write methods are `@Transactional`; read methods are `@Transactional(readOnly = true)`. Note: section 4.5 shows `create` returning `Booking` for brevity; map it to `BookingResponse` before returning.

The optional nested equipment-bookings endpoint is not part of the current controllers or service methods.

**CORS config** (skip this if you use the Angular proxy):

```java
@Configuration
public class CorsConfig implements WebMvcConfigurer {
  @Override
  public void addCorsMappings(CorsRegistry registry) {
    registry.addMapping("/api/**")
            .allowedOrigins("http://localhost:4200")
            .allowedMethods("GET", "POST", "PUT", "DELETE");
  }
}
```

---

## 5. Backend Unit Tests

Use `@ExtendWith(MockitoExtension.class)` with mocked repositories.

### Cost calculation

- 1-day rental equals the daily rate
- 5-day rental equals 5 × rate
- Multi-day rental across a month boundary
- `end < start` throws an exception

### Overlap validation

- Exact same dates: conflict
- Partial overlap at start: conflict
- Partial overlap at end: conflict
- New range fully inside existing: conflict
- New range fully surrounding existing: conflict
- Adjacent (new start = existing end + 1): allowed
- Different equipment, same dates: allowed
- Update ignores its own booking

### Equipment deletion

- Has bookings: throws `EquipmentInUseException`, and `verify(repo, never()).deleteById(any())`
- No bookings: deleted
- Unknown ID: throws `ResourceNotFoundException`

**Optional:** add `@WebMvcTest` tests to confirm the exception handler returns the right status codes.

---

## 6. Frontend (Angular 18+)

### 6.1 Setup

```bash
ng new rental-ui --standalone --routing --style=scss
cd rental-ui
ng add @angular/material
```

### 6.2 Structure

```
src/app
 ├─ core        (api services, error.interceptor, models)
 ├─ equipment   (equipment-list, equipment-form, equipment.store.ts)
 ├─ bookings    (booking-list, booking-form, booking.store.ts)
 └─ shared      (snackbar service)
```

### 6.3 Routes

- `/equipment`
- `/equipment/new`
- `/equipment/:id/edit`
- `/bookings`
- `/bookings/new`
- `/bookings/:id/edit`

### 6.4 RxJS state pattern

```ts
@Injectable({ providedIn: 'root' })
export class EquipmentStore {
  private readonly _items$ = new BehaviorSubject<Equipment[]>([]);
  readonly items$ = this._items$.asObservable();
  private readonly _loading$ = new BehaviorSubject(false);
  readonly loading$ = this._loading$.asObservable();

  constructor(private api: EquipmentApi) {}

  load() {
    this._loading$.next(true);
    this.api.getAll()
      .pipe(finalize(() => this._loading$.next(false)))
      .subscribe(list => this._items$.next(list));
  }

  add(e: Equipment) {
    return this.api.create(e).pipe(
      tap(c => this._items$.next([...this._items$.value, c])));
  }

  remove(id: number) {
    return this.api.delete(id).pipe(
      tap(() => this._items$.next(this._items$.value.filter(i => i.id !== id))));
  }
}
```

### 6.5 Good places to use RxJS

- **`switchMap`** for the postal-code field:
  ```ts
  form.controls.postalCode.valueChanges.pipe(
    debounceTime(350),
    distinctUntilChanged(),
    switchMap(value => {
      const zip = (value ?? '').trim();
      if (!/^\d{5}$/.test(zip)) return EMPTY;
      return this.locationApi.lookup(zip).pipe(
        catchError(error => {
          this.lookupError = getApiErrorMessage(error);
          return EMPTY;
        })
      );
    })
  )
  ```
  Switching on every input (including incomplete postal codes) cancels an older lookup when the user edits the field.
- **`combineLatest`** for search text + category filters on the list
- **`catchError`** plus an HTTP interceptor that shows backend error messages in a snackbar
- **`async` pipe** in templates instead of manual subscriptions

### 6.6 Key UI behaviors

- Booking form: equipment dropdown, date range picker, live estimated cost (rate × days), postal code that auto-fills city/state
- The booking request persists looked-up city and state when present; both remain optional if lookup fails.
- Show backend 409 messages clearly (e.g., "Already booked for these dates")
- Confirm before delete; surface the "in use" error if deletion is blocked
- Optional: disable already-booked dates using `GET /api/equipment/{id}/bookings`
- Loading spinners and empty states on lists

---

## 7. Configuration Notes

```properties
spring.datasource.url=jdbc:h2:mem:rentaldb
spring.h2.console.enabled=true
spring.jpa.hibernate.ddl-auto=update
spring.jpa.defer-datasource-initialization=true
```

- Enable CORS for `http://localhost:4200`, **or** use an Angular `proxy.conf.json` pointing to `http://localhost:8080`.
- Use `data.sql` to seed a few instruments (guitar, keyboard, drum kit, etc.).

---

## 8. README Contents

Your README should include:

1. Project overview and tech stack
2. Setup and run steps (backend: `mvn -f backend/pom.xml spring-boot:run`; frontend: `cd rental-ui && npm start`)
3. Endpoint documentation, including the external postal-code lookup (request, sample response, 404/503)
4. Assumptions:
   - End date is **inclusive** (cost = rate × (days between + 1))
   - Deletion rule (e.g., any booking blocks deletion, or only future/active ones)
   - Lookup is optional and never blocks a booking
5. How to run backend tests: `mvn -f backend/pom.xml test`; frontend tests: `cd rental-ui && npm test -- --watch=false --browsers=ChromeHeadless`

---

## 9. Final Checklist

- [ ] CRUD for equipment and bookings works end to end
- [ ] Overlap rejected on create **and** update
- [ ] Equipment with bookings can't be deleted
- [ ] Validation errors return 400 with field details
- [ ] Single `@RestControllerAdvice` handles all errors
- [ ] `@Transactional` on every write method
- [ ] RestTemplate lookup has timeouts and fails gracefully
- [ ] Unit tests for cost, overlap, and deletion pass (`mvn -f backend/pom.xml test`)
- [ ] RxJS used for state (`BehaviorSubject` stores, `switchMap`, `combineLatest`)
- [ ] README with setup steps, endpoint docs, and your assumptions
