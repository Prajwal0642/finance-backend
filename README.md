# Finance Data Processing and Access Control Backend

A RESTful backend for a finance dashboard system — built with **Node.js**, **Express**, and **PostgreSQL**. Supports role-based access control, financial record management, and dashboard analytics APIs.

---

## Tech Stack

| Layer        | Choice                      |
|--------------|-----------------------------|
| Runtime      | Node.js                     |
| Framework    | Express.js                  |
| Database     | PostgreSQL                  |
| Auth         | JWT (jsonwebtoken)          |
| Validation   | express-validator           |
| Password     | bcryptjs                    |
| Testing      | Jest + Supertest            |

---

## Project Structure

```
finance-backend/
├── sql/
│   └── setup.js              # Schema creation + seed data
├── src/
│   ├── app.js                # Express app entry point
│   ├── config/
│   │   └── db.js             # PostgreSQL connection pool
│   ├── controllers/          # Request handlers
│   │   ├── auth.controller.js
│   │   ├── user.controller.js
│   │   ├── record.controller.js
│   │   └── dashboard.controller.js
│   ├── middleware/
│   │   ├── authenticate.js   # JWT verification
│   │   ├── authorize.js      # Role-based access guard
│   │   └── validate.js       # express-validator error formatter
│   ├── models/               # Database query layer
│   │   ├── user.model.js
│   │   └── record.model.js
│   ├── routes/               # Route definitions
│   │   ├── auth.routes.js
│   │   ├── user.routes.js
│   │   ├── record.routes.js
│   │   └── dashboard.routes.js
│   ├── services/             # Business logic
│   │   ├── auth.service.js
│   │   └── dashboard.service.js
│   └── utils/
│       └── errorHandler.js   # Global error handler
└── tests/
    └── api.test.js           # Integration tests
```

---

## Setup Instructions

### 1. Clone & Install

```bash
git clone https://github.com/YOUR_USERNAME/finance-backend.git
cd finance-backend
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` with your PostgreSQL credentials and a secure JWT secret:

```env
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=finance_db
DB_USER=postgres
DB_PASSWORD=yourpassword
JWT_SECRET=your_super_secret_key
JWT_EXPIRES_IN=7d
```

### 3. Create PostgreSQL Database

```bash
psql -U postgres -c "CREATE DATABASE finance_db;"
```

### 4. Run Database Setup (Schema + Seed)

```bash
npm run db:setup
```

This creates the tables and inserts a default **admin** user:
- Email: `admin@finance.com`
- Password: `password` *(change immediately in production)*

### 5. Start the Server

```bash
# Development (auto-reload)
npm run dev

# Production
npm start
```

Server runs at: `http://localhost:3000`

---

## Role System

| Role      | Permissions                                              |
|-----------|----------------------------------------------------------|
| `viewer`  | Read financial records only                              |
| `analyst` | Read records + create/update records + view dashboard    |
| `admin`   | Full access — all of the above + manage users + delete   |

Roles follow a **hierarchical** model: `viewer < analyst < admin`.

---

## API Reference

### Health Check

```
GET /health
```

---

### Authentication  `/api/auth`

#### Register
```
POST /api/auth/register
```
Body:
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "secret123",
  "role": "analyst"
}
```

#### Login
```
POST /api/auth/login
```
Body:
```json
{
  "email": "jane@example.com",
  "password": "secret123"
}
```
Response includes a `token` — include it in subsequent requests:
```
Authorization: Bearer <token>
```

#### Get Current User
```
GET /api/auth/me
```

---

### Users  `/api/users`  *(Admin only)*

| Method | Endpoint         | Description          |
|--------|------------------|----------------------|
| GET    | `/api/users`     | List all users       |
| GET    | `/api/users/:id` | Get user by ID       |
| POST   | `/api/users`     | Create a new user    |
| PATCH  | `/api/users/:id` | Update user / role   |
| DELETE | `/api/users/:id` | Delete user          |

**PATCH body** (all fields optional):
```json
{
  "name": "New Name",
  "role": "analyst",
  "is_active": false
}
```

---

### Financial Records  `/api/records`

| Method | Endpoint            | Role Required     | Description             |
|--------|---------------------|-------------------|-------------------------|
| GET    | `/api/records`      | viewer+           | List records (filtered) |
| GET    | `/api/records/:id`  | viewer+           | Get single record       |
| POST   | `/api/records`      | analyst+          | Create record           |
| PATCH  | `/api/records/:id`  | analyst+          | Update record           |
| DELETE | `/api/records/:id`  | admin             | Soft delete record      |

**Query Filters** for `GET /api/records`:
```
?type=income|expense
&category=Salary
&startDate=2024-01-01
&endDate=2024-12-31
&page=1
&limit=20
```

**POST / PATCH body:**
```json
{
  "amount": 5000.00,
  "type": "income",
  "category": "Salary",
  "record_date": "2024-06-15",
  "notes": "Monthly salary"
}
```

---

### Dashboard  `/api/dashboard`  *(Analyst and Admin)*

| Endpoint                          | Description                         |
|-----------------------------------|-------------------------------------|
| `GET /api/dashboard/summary`      | Total income, expenses, net balance |
| `GET /api/dashboard/categories`   | Totals grouped by category & type   |
| `GET /api/dashboard/recent`       | Recent records (`?limit=10`)        |
| `GET /api/dashboard/trends/monthly` | Monthly trends (`?year=2024`)     |
| `GET /api/dashboard/trends/weekly`  | Weekly trends (`?weeks=8`)        |

**Summary response example:**
```json
{
  "total_income": 15000.00,
  "total_expenses": 7500.00,
  "net_balance": 7500.00
}
```

---

## Running Tests

```bash
npm test
```

Tests are integration tests using Supertest — they run against your actual database and clean up after themselves.

---

## Design Decisions & Assumptions

1. **Soft Deletes for Records** — Financial records are never hard-deleted. The `is_deleted` flag ensures audit trail integrity. Only admins can soft-delete.

2. **Role Hierarchy** — Rather than a flat permission list, roles are hierarchical (`viewer < analyst < admin`). The `authorize` middleware uses numeric levels to check access, making it easy to extend.

3. **JWT Authentication** — Stateless JWT tokens are used. The token embeds `id`, `email`, and `role`. Every protected request re-fetches the user from DB to catch deactivation in real time.

4. **Separation of Concerns** — Routes → Controllers → Services/Models. Controllers handle HTTP concerns only; business logic lives in services; DB queries live in models.

5. **Pagination** — All list endpoints support `?page` and `?limit` to prevent unbounded queries.

6. **Password** — The default seeded admin password is `password` (bcrypt hash). This should be rotated immediately in any real deployment.

7. **No Hard-Delete for Users** — The DELETE endpoint fully removes users from the DB (acceptable for this assignment). In production, soft-deletion or archiving would be preferred.
