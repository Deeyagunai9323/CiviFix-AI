# CiviFix AI — Database Architecture

## 1. Overview

CiviFix AI uses a relational MySQL database for authentication, civic complaint management, department routing, worker assignments, repair evidence, officer supervision and AI-generated analysis results.

The database consists of 18 interconnected tables.

## 2. Database Tables

| Table | Responsibility |
|---|---|
| roles | Defines Citizen, Admin and Officer roles |
| users | Stores user accounts and profile information |
| auth_sessions | Manages authenticated user sessions |
| password_reset_tokens | Stores hashed password recovery tokens |
| audit_logs | Records administrative and security activities |
| departments | Stores municipal departments |
| complaint_categories | Maps civic issue categories to departments |
| media | Stores uploaded image and audio metadata |
| complaints | Stores civic issues, location, priority and resolution status |
| complaint_status_history | Maintains complaint lifecycle history |
| notifications | Stores user-specific notifications |
| complaint_feedback | Stores citizen ratings and feedback |
| wards | Stores geographic administrative areas |
| admin_scopes | Defines administrator department and ward permissions |
| workers | Stores workers managed by administrators |
| assignments | Stores complaint-to-worker assignments |
| complaint_evidence | Stores repair progress and completion evidence |
| reviews | Stores officer review decisions |

## 3. User Roles

### Citizen

Registers an account, submits complaints, uploads evidence, tracks complaint progress and provides feedback.

### Administrator

Manages complaints within assigned scopes, registers workers, creates assignments and submits repair evidence.

### Officer

Manages administrator accounts and scopes, monitors complaints, reviews repair evidence and approves or returns completed work.

Workers do not have separate authentication accounts.

## 4. Complaint Lifecycle

Submitted → Assigned → In progress → Awaiting approval → Resolved

The system additionally supports Returned, Closed and Rejected statuses where permitted by backend business rules.

## 5. Database Integrity

The database uses primary keys, foreign keys, unique constraints, enumerated values and generated columns to maintain relational integrity.

Transactions should be used for operations that modify multiple related records.

## 6. Security

Passwords are hashed using bcrypt.

JWT authentication is supported by database-backed sessions.

Password recovery tokens are stored as hashes rather than plaintext tokens.

Role-based authorization and administrative scopes restrict protected operations.

## 7. Timezone Management

Application database connections use UTC for consistent timestamp handling.

Existing historical records must be reviewed before applying any timestamp conversion.

## 8. Schema Reference

The authoritative database structure is maintained in `database/schema.sql`.

Initial reference data is maintained in `database/seed.sql`.