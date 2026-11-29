# Rental UI

Angular 18 standalone frontend for the Musical Equipment Rental application. It uses Angular Material for forms and tables, RxJS `BehaviorSubject` stores for client state, and typed HTTP services.

## Requirements

- Node.js 22 or another version supported by Angular 18
- npm
- The Spring Boot API running at `http://localhost:8080` for live data

## Start the development server

From this directory:

```powershell
npm install
npm start
```

Open `http://localhost:4200`. The Angular development server forwards `/api` requests to `http://localhost:8080` through `proxy.conf.json`.

## Routes

| Route | Page |
|---|---|
| `/equipment` | Equipment list |
| `/equipment/new` | Create equipment |
| `/equipment/:id/edit` | Edit equipment |
| `/bookings` | Booking list |
| `/bookings/new` | Create booking |
| `/bookings/:id/edit` | Edit booking |

## Features

- Equipment and booking CRUD API services and `BehaviorSubject` stores.
- Equipment forms validate required names/categories and a positive daily rate.
- Booking forms use a Material date-range picker, calculate an inclusive live estimate, and reject past start dates or reversed ranges.
- Entering a five-digit postal code triggers a debounced `switchMap` lookup. The latest lookup cancels earlier requests; lookup errors are displayed but do not block saving a booking.
- City and state are included in the booking request when lookup succeeds.
- HTTP errors show the backend message in a Material snackbar and continue to propagate to the form for inline handling.

The location lookup endpoint is `GET /api/locations/{postalCode}`. The backend calls Zippopotam.us; see the [project README](../README.md) for the API contract and assumptions.

## Build and tests

```powershell
npm run build
npm test -- --watch=false --browsers=ChromeHeadless
```

`npm start` uses the development configuration; `npm run build` creates the production bundle under `dist/rental-ui`.
