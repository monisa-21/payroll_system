# PayLedger — Java Spring Boot Backend

This directory contains a complete Spring Boot 3.4 + Spring Data JPA + H2 REST API that matches the exact API contract used by the React frontend.

## Prerequisites
- Java 21+ (or update `<java.version>` in `pom.xml` to 17)
- Maven 3.9+

## Run Locally
```bash
cd backend-springboot
mvn spring-boot:run
```

The API starts on `http://localhost:8080`.

## Connect the React Frontend
Set this environment variable in the root `.env` file and restart the frontend:
```env
VITE_API_BASE_URL=http://localhost:8080
```

## REST Endpoints
- `GET    /api/dashboard/summary` — Live KPIs, department breakdown, and recent runs
- `GET    /api/employees` — List employees (supports `search`, `department`, `status`)
- `GET    /api/employees/{id}` — Fetch single employee
- `POST   /api/employees` — Create employee (validated)
- `PUT    /api/employees/{id}` — Update employee (validated)
- `DELETE /api/employees/{id}` — Delete employee
- `GET    /api/payroll-runs` — List all payroll runs with payslips
- `GET    /api/payroll-runs/{id}` — Fetch a single payroll run
- `POST   /api/payroll-runs` — Create draft payroll run and compute payslips
- `PATCH  /api/payroll-runs/{id}/status` — Transition status (`DRAFT`, `APPROVED`, `PAID`)
- `DELETE /api/payroll-runs/{id}` — Delete unpaid payroll run
- `GET    /api/payslips` — List payslips (supports `search`, `runId`)
