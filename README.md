# Clinic Management Backend API

A production-ready RESTful backend API for a clinic management system built with **Node.js 20+**, **Express.js**, **MySQL (`mysql2/promise`)**, **Multer**, **JWT**, and **Nodemailer**.

## Features

- **Authentication & RBAC:** Register as `PATIENT` or `DOCTOR` (specialization required for doctors), login with JWT, and role-based route protection.
- **Doctors & Patients:** Partial, case-insensitive doctor search by specialization; patient health profile management (`date_of_birth`, `blood_group`, `allergies`); strict authorization ensuring doctors can only view patient profiles and reports when an `ACCEPTED` or `COMPLETED` appointment exists.
- **Appointments & State Machine:** Patients request appointments (`REQUESTED`); assigned doctors transition `REQUESTED -> ACCEPTED | REJECTED` and `ACCEPTED -> COMPLETED` (enforcing that at least one doctor note exists before completion).
- **Non-Blocking Email Notifications:** Nodemailer notifications on new appointment requests (to doctor) and `ACCEPTED`/`REJECTED` updates (to patient), with graceful console fallback and error isolation so email failures never roll back database writes.
- **Medical Reports:** Single-file `multipart/form-data` upload (PDF, JPG/JPEG, PNG only, max 5 MB) with UUID-based safe filenames, authorized downloads, and dual DB + disk deletion.
- **Doctor Notes:** Only the assigned doctor can add notes; both the owning patient and assigned doctor can read them.
- **API Documentation:** Interactive Swagger UI served at `/api-docs` (`swagger.yaml`) and a ready-to-import `postman_collection.json`.

---

## Project Structure

```text
.
├── app.js
├── server.js
├── schema.sql
├── swagger.yaml
├── postman_collection.json
├── Dockerfile
├── docker-compose.yml
├── .env.example
├── uploads/
└── src/
    ├── config/
    │   └── db.js
    ├── controllers/
    │   ├── appointment.controller.js
    │   ├── auth.controller.js
    │   ├── doctor.controller.js
    │   ├── note.controller.js
    │   ├── patient.controller.js
    │   └── report.controller.js
    ├── middleware/
    │   ├── auth.middleware.js
    │   ├── error.middleware.js
    │   ├── upload.middleware.js
    │   └── validate.middleware.js
    ├── routes/
    │   ├── appointment.routes.js
    │   ├── auth.routes.js
    │   ├── doctor.routes.js
    │   ├── note.routes.js
    │   ├── patient.routes.js
    │   └── report.routes.js
    ├── services/
    │   ├── appointment.service.js
    │   ├── auth.service.js
    │   ├── doctor.service.js
    │   ├── email.service.js
    │   ├── note.service.js
    │   ├── patient.service.js
    │   └── report.service.js
    ├── utils/
    │   ├── ApiError.js
    │   ├── asyncHandler.js
    │   └── response.js
    └── validators/
        ├── appointment.validator.js
        ├── auth.validator.js
        ├── doctor.validator.js
        ├── note.validator.js
        ├── patient.validator.js
        └── report.validator.js
```

---

## Prerequisites

- **Node.js** v20+
- **MySQL** 8.0+
- *(Optional)* **Docker & Docker Compose** for one-click containerized setup

---

## Local Setup

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/rohitkumar7619/-Clinic-Management.git
cd -Clinic-Management
npm install
```

### 2. Import the MySQL Schema

Run `schema.sql` against your local MySQL server:

```bash
mysql -u root -p < schema.sql
```

This creates the `clinic_management` database and all 6 tables (`users`, `doctors`, `patients`, `appointments`, `medical_reports`, `doctor_notes`).

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and update the values:

```bash
cp .env.example .env
```

| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | HTTP server port | `5000` |
| `DB_HOST` | MySQL host | `localhost` |
| `DB_PORT` | MySQL port | `3306` |
| `DB_USER` | MySQL username | `root` |
| `DB_PASSWORD` | MySQL password | `secret` |
| `DB_NAME` | Database name | `clinic_management` |
| `JWT_SECRET` | Secret key for signing JWTs | `super_secret_key` |
| `JWT_EXPIRES_IN` | JWT expiration duration | `7d` |
| `SMTP_HOST` | SMTP server host (optional in dev) | `smtp.ethereal.email` |
| `SMTP_PORT` | SMTP port | `587` |
| `SMTP_USER` | SMTP username | `user` |
| `SMTP_PASS` | SMTP password | `pass` |
| `EMAIL_FROM` | Sender address | `"Clinic <no-reply@clinic.local>"` |

> **Note:** If `SMTP_HOST`, `SMTP_USER`, or `SMTP_PASS` are left unconfigured, emails gracefully fall back to console logging.

### 4. Run the Server

```bash
# Development mode (with nodemon)
npm run dev

# Production mode
npm start
```

The API will be available at `http://localhost:5000` and Swagger UI at `http://localhost:5000/api-docs`.

---

## One-Click Docker Deployment

Start both the Node.js API and MySQL 8.0 (with `schema.sql` auto-initialized):

```bash
docker-compose up --build
```

Once healthy, open `http://localhost:5000/api-docs`.

---

## End-to-End Testing Workflow

1. **Register** a `DOCTOR` (`POST /api/auth/register` with `specialization`) and a `PATIENT`.
2. **Login** as both users (`POST /api/auth/login`) to obtain JWT tokens.
3. **Search Doctors** (`GET /api/doctors?specialization=cardio`).
4. **Update Patient Profile** (`PUT /api/patients/me` as `PATIENT`).
5. **Upload Medical Report** (`POST /api/reports` as `PATIENT` with `title` and `file`).
6. **Request Appointment** (`POST /api/appointments` as `PATIENT`).
7. **Accept Appointment** (`PATCH /api/appointments/:id/status` with `{"status": "ACCEPTED"}` as the assigned `DOCTOR`).
8. **View Patient Profile & Reports** (`GET /api/patients/:patientId` and `GET /api/patients/:patientId/reports` as the `DOCTOR`).
9. **Add Doctor Note** (`POST /api/appointments/:appointmentId/notes` as the assigned `DOCTOR`).
10. **Complete Appointment** (`PATCH /api/appointments/:id/status` with `{"status": "COMPLETED"}` — succeeds only after a note is added).

Import `postman_collection.json` into Postman to run all endpoints immediately.
