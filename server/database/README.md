# CiviFix AI — Database Setup

## Requirements

- MySQL Server 8.0
- MySQL Command Line Client or MySQL Workbench
- Node.js and npm

## Database Installation

Create a new MySQL database:

```sql
CREATE DATABASE civifix_ai
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE civifix_ai;
```

Import the database files in the following order:

1. `schema.sql`
2. `seed.sql`

Using MySQL Command Line Client:

```sql
SOURCE path/to/server/database/schema.sql;
SOURCE path/to/server/database/seed.sql;
```

Replace the path with the actual location of the project.

Only import the schema into a new, empty database. Importing into an existing database may overwrite tables.

## Database Verification

```sql
SHOW TABLES;
```

The database contains 18 tables.

Expected initial reference data:

- Roles: 3
- Departments: 6
- Complaint categories: 7
- Demonstration wards: 7

The seed file does not intentionally include citizen accounts, complaints, passwords, authentication sessions or private media.

## Account Initialization

The officer account must be initialized using the backend officer setup script and locally configured environment variables.

Citizens register through the public registration API.

Administrators are created by the officer.

## Timezone

The application database connection uses UTC.

Frontend applications should convert UTC timestamps into the user's local timezone for display.

## Security

- Never commit `.env` files.
- Never export production user records into the repository.
- Never store plaintext passwords.
- Keep private media outside public directories.
- Use a restricted database account for production deployment.

## Migrations

Future database structure changes should be recorded as numbered SQL migration files inside the `migrations` directory.

Always back up existing data before applying migrations.