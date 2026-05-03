# GoCeylon – Community-Based Tourism Platform

**A decentralized, community-based tourism mobile ecosystem connecting tourists with authentic local experiences across Sri Lanka.**

```
GoCeylon_Mobile/
├── backend/          ← Node.js + Express + MongoDB API (this guide)
└── frontend/         ← React Native mobile app (see FRONTEND_GUIDE.md)
```

---

## Quick Start (Backend)

```bash
cd backend
npm install
cp .env.example .env   # fill in your values
npm run seed           # seed test data
npm run dev            # start dev server on :5000
```

---

## API Base URL

```
http://localhost:5000/api/v1
```

Health check: `GET /health`

---

## Test Accounts (after running seed)

| Role     | Email                    | Password        |
|----------|--------------------------|-----------------|
| Admin    | admin@goceylon.com       | Admin@1234      |
| Provider | provider@goceylon.com    | Provider@1234   |
| Tourist  | tourist@goceylon.com     | Tourist@1234    |

---

## Documentation

- **[FRONTEND_GUIDE.md](./FRONTEND_GUIDE.md)** – How to build the React Native frontend
- **[backend/README.md](./backend/README.md)** – Full API reference

---

## Team Member Assignments

| Member | Module                              | Branch        |
|--------|-------------------------------------|---------------|
| 1      | User Management & Auth              | `feat/auth`   |
| 2      | Activity & Event Listing            | `feat/listings` |
| 3      | Location-Based Discovery Map        | `feat/discovery` |
| 4      | Booking & Reservation System        | `feat/bookings` |
| 5      | Payment Processing & Finance        | `feat/payments` |
| 6      | Review System & Admin Panel         | `feat/reviews-admin` |
