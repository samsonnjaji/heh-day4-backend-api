# Homeland Jobs API - Day 4 Backend Practical Build

Candidate: **NJAJI SIBONA**  
Candidate ID: **HEH/DK1/010**

This is a Node.js/Express API for the Homeland Jobs platform. It implements authentication, jobs, proposals, contracts, and escrow simulation logic for the Day 4 backend assessment.

## Tech Stack

- Node.js
- Express.js
- bcryptjs
- JSON Web Tokens
- Jest
- Supertest
- In-memory data store for assessment/demo use

## Setup Steps

```bash
npm install
cp .env.example .env
npm run dev
```

The API runs on:

```text
http://localhost:4000
```

Run tests:

```bash
npm test
```

## Environment Variables

See `.env.example`.

```text
PORT=4000
JWT_SECRET=change_this_access_secret
JWT_REFRESH_SECRET=change_this_refresh_secret
NODE_ENV=development
```

## Project Structure

```text
src/
  app.js
  server.js
  data/
    store.js
  middleware/
    auth.js
  routes/
    auth.routes.js
    jobs.routes.js
    contracts.routes.js
  services/
    escrow.service.js
  utils/
    responses.js
    tokens.js
    validation.js
tests/
  auth.test.js
postman/
  HEH-Day4-API.postman_collection.json
.env.example
```

The code is separated by feature so that authentication, jobs, contracts, middleware, validation, and escrow logic are easy to maintain and test.

## Standard JSON Response Format

Success:

```json
{
  "success": true,
  "message": "Action completed.",
  "data": {}
}
```

Error:

```json
{
  "success": false,
  "message": "Validation failed.",
  "errors": {}
}
```

## Authentication Endpoints

### POST `/api/auth/register`

Auth required: No

Request body:

```json
{
  "name": "Samson Njaji",
  "email": "samson@example.com",
  "phone": "0712345678",
  "password": "Password1",
  "role": "freelancer"
}
```

Validations:

- name required
- valid email format
- Kenyan phone format: `07XXXXXXXX` or `2547XXXXXXXX`
- password minimum 8 characters, at least 1 uppercase letter and 1 number
- role must be `freelancer` or `employer`

Success: `201 Created` with user object and no password hash.

Errors:

- `400` validation error
- `409` email already registered

---

### POST `/api/auth/login`

Auth required: No

Request body:

```json
{
  "email": "samson@example.com",
  "password": "Password1"
}
```

Success: `200 OK`

Returns:

- access token with 1 hour expiry
- refresh token with 7 day expiry

JWT payload contains only:

```json
{
  "userId": 1,
  "role": "freelancer"
}
```

Errors:

- `400` validation error
- `401` invalid credentials

---

### POST `/api/auth/refresh`

Auth required: No

Request body:

```json
{
  "refreshToken": "paste-refresh-token-here"
}
```

Success: `200 OK` with a new access token.

Errors:

- `400` refresh token missing
- `401` invalid or expired refresh token

---

### GET `/api/auth/me`

Auth required: Bearer token

Success: `200 OK` with current user profile and no password hash.

Errors:

- `401` missing, expired, or invalid token
- `404` user not found

## Jobs and Proposals Endpoints

### GET `/api/jobs`

Auth required: No

Supported query params:

```text
search
category
location
budget_min
budget_max
sort=newest|budget_high|budget_low
page
limit
```

Success: `200 OK`

Returns paginated jobs with total count.

---

### POST `/api/jobs`

Auth required: Employer only

Request body:

```json
{
  "title": "Build a company website",
  "description": "I need a responsive company website with contact form and service pages.",
  "category": "Web Development",
  "location": "Nairobi",
  "budget": 50000
}
```

Success: `201 Created`

Errors:

- `401` not authenticated
- `403` wrong role
- `400` validation error

---

### GET `/api/jobs/:id`

Auth required: No

Success: `200 OK`

Returns full job and proposal count.

Errors:

- `404` job not found

---

### POST `/api/jobs/:id/proposals`

Auth required: Freelancer only

Request body:

```json
{
  "cover_letter": "I have experience building similar platforms and can deliver a clean backend implementation.",
  "proposed_budget": 45000,
  "timeline_days": 10
}
```

Success: `201 Created`

Errors:

- `401` not authenticated
- `403` wrong role
- `400` validation error
- `404` job not found
- `409` duplicate proposal by the same freelancer for the same job

---

### PUT `/api/jobs/:id/proposals/:proposalId/accept`

Auth required: Employer only and must own the job

Success: `201 Created`

Actions:

- accepted proposal becomes `accepted`
- other proposals for the same job become `rejected`
- job becomes `awarded`
- contract record is created

Errors:

- `401` not authenticated
- `403` wrong role or employer does not own job
- `404` job or proposal not found

## Escrow Simulation Endpoints

### POST `/api/contracts/:id/fund`

Auth required: Employer only and must own the contract

Success: `201 Created`

Actions:

- creates mock escrow funding payment
- sets contract status to `funded`
- returns mock M-Pesa receipt number

---

### POST `/api/contracts/:id/deliver`

Auth required: Freelancer only and must own the contract

Success: `200 OK`

Actions:

- sets contract status to `delivered`
- records `deliveredAt`

---

### POST `/api/contracts/:id/approve`

Auth required: Employer only and must own the contract

Success: `200 OK`

Actions:

- releases 92% to freelancer
- records 8% platform fee
- changes contract status to `released`

---

### POST `/api/contracts/:id/dispute`

Auth required: Employer or freelancer on that contract

Request body:

```json
{
  "reason": "The delivered work does not match the agreed requirements."
}
```

Success: `201 Created`

Errors:

- `400` reason less than 20 characters
- `403` user is not part of the contract

---

### POST `/api/contracts/auto-release/run`

Auth required: Admin only

This endpoint is included for manual testing of the standalone `autoReleaseEscrow()` utility. The actual utility is inside:

```text
src/services/escrow.service.js
```

## Postman Collection

The Postman collection is included here:

```text
postman/HEH-Day4-API.postman_collection.json
```

It covers the main auth, jobs, proposals, and escrow endpoints.

## Automated Tests

The tests cover:

1. Successful registration returns `201` with correct fields.
2. Login with wrong password returns `401`.
3. Freelancer cannot post a job and receives `403`.

Run:

```bash
npm test
```

## AI Tools Used

AI tool used: ChatGPT.

Purpose:

- Planning folder structure
- Drafting API route structure
- Writing validation and middleware patterns
- Preparing README and documentation
- Checking assessment requirements against the implementation

Declaration:

I understand the submitted code and can explain the route logic, validation, authentication flow, role-based access control, and escrow simulation design.

## Known Limitations

- This assessment version uses an in-memory store, so data resets when the server restarts.
- No real M-Pesa integration is used; escrow funding uses mock receipt generation.
- Production deployment would require a real database, refresh-token revocation strategy, rate limiting, logging, and stronger secrets management.
