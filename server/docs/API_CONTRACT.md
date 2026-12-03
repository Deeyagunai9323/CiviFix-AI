# CiviFix AI — Backend API Contract

## 1. API Configuration

Base URL: `http://localhost:5000/api`

Framework: Node.js and Express.js

Database: MySQL 8.0

Authentication: JWT Bearer Token

Content Type: application/json

File Upload Content Type: multipart/form-data

Protected requests must include:

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

## 2. Authentication APIs

| Method | Endpoint | Access |
|---|---|---|
| POST | /auth/register | Public |
| POST | /auth/login | Public |
| GET | /auth/me | Authenticated |
| POST | /auth/logout | Authenticated |
| PATCH | /auth/change-password | Authenticated |
| POST | /auth/forgot-password | Public |
| POST | /auth/reset-password | Public |

### Citizen Registration

POST `/auth/register`

```json
{
  "fullName": "Test Citizen",
  "email": "citizen@example.com",
  "phone": "9876543210",
  "password": "Example@123",
  "confirmPassword": "Example@123"
}
```

Public registration creates citizen accounts only.

### Login

POST `/auth/login`

```json
{
  "email": "citizen@example.com",
  "password": "Example@123"
}
```

The backend determines the user's role from the registered account.

### Forgot Password

POST `/auth/forgot-password`

```json
{
  "email": "citizen@example.com"
}
```

A password recovery email is generated for eligible active accounts.

### Reset Password

POST `/auth/reset-password`

```json
{
  "token": "RESET_TOKEN_FROM_EMAIL",
  "newPassword": "NewExample@456"
}
```

Reset tokens expire after 15 minutes and are single-use. Successful password recovery revokes existing authenticated sessions.

## 3. Public Reference APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /health | Backend and database health |
| GET | /categories | Active complaint categories |
| GET | /departments | Active municipal departments |

## 4. Citizen APIs

All citizen operations require the appropriate citizen authorization.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /citizen/dashboard | Dashboard statistics |
| POST | /citizen/complaints/analyze | Complaint assessment |
| POST | /citizen/complaints/duplicates | Duplicate checking |
| POST | /citizen/complaints | Submit complaint |
| GET | /citizen/complaints | List citizen complaints |
| GET | /citizen/complaints/:id | Complaint details |
| GET | /citizen/complaints/:id/history | Complaint history |
| POST | /citizen/complaints/:id/feedback | Submit feedback |
| POST | /citizen/complaints/:id/reopen | Reopen eligible complaint |
| GET | /citizen/notifications | List notifications |
| PATCH | /citizen/notifications/:id/read | Mark notification as read |

The analysis and duplicate-checking contracts must be finalized with the AI developer.

Citizen complaint ownership must be enforced by the backend.

## 5. Administrator APIs

Administrators operate within their assigned department and ward scopes.

### Worker Management

| Method | Endpoint |
|---|---|
| GET | /admin/workers |
| GET | /admin/workers/:id |
| POST | /admin/workers |
| PATCH | /admin/workers/:id |
| PATCH | /admin/workers/:id/status |

Create worker example:

```json
{
  "fullName": "Test Worker",
  "phone": "9876543210",
  "departmentId": 1,
  "specialization": "Road repair"
}
```

Workers do not have login accounts.

### Complaint and Assignment Management

| Method | Endpoint |
|---|---|
| GET | /admin/complaints/:id/history |
| POST | /admin/complaints/:id/assign |
| GET | /admin/assignments |
| GET | /admin/assignments/:id |
| PATCH | /admin/assignments/:id/start |
| PATCH | /admin/assignments/:id/progress |
| PATCH | /admin/assignments/:id/cancel |

Assignment request:

```json
{
  "workerId": "WORKER_UUID",
  "dueAt": "2027-01-01T12:00:00.000Z",
  "instructions": "Inspect and repair the damaged road."
}
```

The dueAt value must be a future UTC timestamp. Replace the example date when testing.

Progress request:

```json
{
  "note": "Repair work is progressing."
}
```

Cancellation requires a note and is restricted to assignments that have not started.

### Repair Evidence

| Method | Endpoint |
|---|---|
| POST | /admin/complaints/:id/evidence |
| GET | /admin/complaints/:id/evidence |
| POST | /admin/complaints/:id/request-review |

Evidence request:

```json
{
  "mediaId": "UPLOADED_MEDIA_UUID",
  "type": "AFTER",
  "note": "Repair completed successfully."
}
```

Supported evidence types:

- BEFORE
- START
- PROGRESS
- AFTER

AFTER evidence requires media uploaded with purpose COMPLETION. Other evidence types require purpose PROGRESS.

Review request:

```json
{
  "completionNote": "The road has been repaired."
}
```

An after-photo is required before submitting completed repairs for officer approval.

### Administrator Notifications

| Method | Endpoint |
|---|---|
| GET | /admin/notifications |
| PATCH | /admin/notifications/:id/read |

## 6. Officer APIs

### Administrator Account Management

| Method | Endpoint |
|---|---|
| POST | /officer/admins |
| GET | /officer/admins |
| PATCH | /officer/admins/:id |

Only the officer can provision and manage administrator accounts.

### Complaint Monitoring

| Method | Endpoint |
|---|---|
| GET | /officer/dashboard |
| GET | /officer/complaints |
| GET | /officer/complaints/:id |
| GET | /officer/complaints/:id/history |
| GET | /officer/complaints/:id/evidence |
| PATCH | /officer/complaints/:id/route |

Supported complaint list filters include status, overdue=true and unrouted=true.

Routing request:

```json
{
  "wardId": 1,
  "adminId": "ADMIN_UUID",
  "reason": "Complaint belongs to the assigned ward."
}
```

adminId may be null when routing without selecting a particular administrator.

### Ward and Scope Management

| Method | Endpoint |
|---|---|
| GET | /officer/wards |
| GET | /officer/scopes |
| POST | /officer/scopes |
| PATCH | /officer/scopes/:id |

Create scope:

```json
{
  "adminId": "ADMIN_UUID",
  "departmentId": 1,
  "wardId": 1
}
```

Update scope:

```json
{
  "active": false
}
```

A scope cannot be deactivated while it contains outstanding assigned complaints.

### Repair Review

| Method | Endpoint |
|---|---|
| GET | /officer/reviews |
| GET | /officer/reviews/:id |
| PATCH | /officer/reviews/:id/decision |

Supported review filters: Pending, Approved, Returned and all.

Approval request:

```json
{
  "decision": "Approved",
  "reason": "Repair evidence verified."
}
```

Return request:

```json
{
  "decision": "Returned",
  "reason": "Additional repair work is required."
}
```

The path parameter must be the review ID, not the complaint ID.

Approved reviews transition the complaint to Resolved. Returned reviews transition the complaint to Returned.

### Analytics and Notifications

| Method | Endpoint |
|---|---|
| GET | /officer/analytics |
| GET | /officer/audit-logs |
| GET | /officer/notifications |
| PATCH | /officer/notifications/:id/read |

## 7. Shared Profile APIs

| Method | Endpoint |
|---|---|
| GET | /profile |
| PATCH | /profile |
| PATCH | /profile/preferences |
| PATCH | /profile/avatar |
| DELETE | /profile/avatar |

Update profile:

```json
{
  "fullName": "Updated Name",
  "phone": "9876543210",
  "address": "Pune, Maharashtra"
}
```

Update language:

```json
{
  "language": "mr"
}
```

Supported languages: en, hi and mr.

Update profile photograph:

```json
{
  "mediaId": "PROFILE_MEDIA_UUID"
}
```

## 8. Secure Media APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /media | Upload media |
| GET | /media/:id | Retrieve authorized media |

Uploads use multipart/form-data with file and purpose fields.

| Role | Allowed purposes |
|---|---|
| Citizen | COMPLAINT, VOICE, PROFILE |
| Admin | PROGRESS, COMPLETION, PROFILE |
| Officer | PROFILE |

Supported image formats: JPEG, PNG and WebP.

Supported audio formats: WAV, WebM and Ogg, subject to server validation.

Example upload response:

```json
{
  "success": true,
  "data": {
    "mediaId": "MEDIA_UUID",
    "url": "/api/media/MEDIA_UUID",
    "mimeType": "image/jpeg"
  }
}
```

Private media requests require appropriate authorization.

## 9. Response Conventions

Successful responses commonly contain success and data or message fields. Exact response structures may differ across modules.

Typical error response:

```json
{
  "success": false,
  "message": "Invalid request"
}
```

| Status | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 400 | Invalid request |
| 401 | Authentication required or invalid |
| 403 | Insufficient permissions |
| 404 | Resource not found or inaccessible |
| 409 | Conflict or invalid lifecycle transition |
| 415 | Unsupported media format |
| 429 | Rate limit exceeded |
| 500 | Internal server error |
| 503 | Service unavailable |

## 10. Complaint Lifecycle

Submitted → Assigned → In progress → Awaiting approval → Resolved

Officer rejection of repair evidence transitions the complaint to Returned for further work.

Other transitions must follow the corresponding backend business rules.

## 11. Integration Requirements

- Use the correct JWT token for each user role.
- Preserve exact status values and field names.
- Store and transmit timestamps consistently in UTC.
- Do not expose private media or authentication secrets.
- Use complaint IDs for complaint operations.
- Use assignment IDs for worker assignment operations.
- Use review IDs for officer review decisions.
- Handle unsuccessful responses before updating the user interface.
- Do not implement role authorization solely in the frontend.

## 12. Documentation Verification

This contract is based on the available backend route output and previous API tests.

The complete authentication controller, administrator dashboard and complaint listing routes, citizen complaint payloads and administrator provisioning payloads must be checked against their source files before this document is treated as an exhaustive API specification.