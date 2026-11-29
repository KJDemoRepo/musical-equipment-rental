# Musical Equipment Rental

A Spring Boot REST API and Angular 18 standalone application for managing musical equipment and rental bookings.

## Stack

- Java 17, Spring Boot 3.3, Spring Web, Spring Data JPA, Bean Validation
- H2 in-memory database
- Angular 18, Angular Material, RxJS
- Maven, JUnit 5, Mockito, Karma

## Run locally

### Backend

The Spring Boot project is in `backend/`. From the repository root, run:

```powershell
mvn -f backend/pom.xml test
mvn -f backend/pom.xml spring-boot:run
```

The configured datasource is an in-memory H2 database at `jdbc:h2:mem:rentaldb`. The H2 console is available at `/h2-console` while the backend is running.

### Frontend

Use Node.js 22 or another Angular 18-compatible Node release:

```powershell
cd rental-ui
npm install
npm start
```

Open `http://localhost:4200`. The development server proxies `/api` requests to `http://localhost:8080` using [proxy.conf.json](./rental-ui/proxy.conf.json).

```powershell
npm run build
npm test -- --watch=false --browsers=ChromeHeadless
```

See the [frontend README](./rental-ui/README.md) for routes and UI behavior.

## API

| Method | Path | Purpose |
|---|---|---|
| GET, POST | `/api/equipment` | List or create equipment |
| GET, PUT, DELETE | `/api/equipment/{id}` | Read, update, or delete equipment |
| GET, POST | `/api/bookings` | List or create bookings |
| GET, PUT, DELETE | `/api/bookings/{id}` | Read, update, or delete bookings |
| GET | `/api/locations/{postalCode}` | Look up a US postal code |

Booking request dates use ISO format (`YYYY-MM-DD`). `city` and `state` may be included when available from postal-code lookup:

```json
{
  "equipmentId": 1,
  "customerName": "Alex Example",
  "customerEmail": "alex@example.com",
  "postalCode": "17055",
  "city": "Mechanicsburg",
  "state": "PA",
  "startDate": "2026-12-01",
  "endDate": "2026-12-03"
}
```

The location endpoint returns, for example:

```json
{ "postalCode": "17055", "city": "Mechanicsburg", "state": "PA" }
```

Errors use a common response containing `timestamp`, `status`, `error`, `message`, and optional `fieldErrors`. Validation and invalid date ranges return 400, missing resources return 404, booking conflicts and equipment-in-use errors return 409, and location-service failures return 503.

## Rules and assumptions

- The rental end date is inclusive. Cost is `dailyRate × (days between + 1)`.
- Equipment cannot be deleted while any booking references it.
- Booking date ranges cannot overlap for the same equipment; adjacent dates are allowed.
- Postal lookup is optional. Lookup failures are shown to the user but do not prevent booking submission; city and state remain empty if lookup did not succeed.
- The location service calls `https://api.zippopotam.us/us/{postalCode}` with 3-second connection and read timeouts.
