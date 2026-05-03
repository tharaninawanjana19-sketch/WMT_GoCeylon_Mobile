# GoCeylon Backend API Documentation

This directory contains the Express.js + MongoDB backend for the GoCeylon Mobile App.

## Features
- **JWT Authentication** with roles (tourist, provider, admin).
- **Location-Based Queries** using MongoDB GeoJSON ($nearSphere).
- **Payment Processing** mock integration.
- **Image Uploads** via Cloudinary & Multer.
- **Robust Security** (Helmet, Rate Limiting, Mongo Sanitize).
- **RESTful API Design**.

## Architecture & Structure
```text
backend/
├── src/
│   ├── config/        # Cloudinary, Database, Email settings
│   ├── controllers/   # Route handlers
│   ├── middleware/    # Auth, Error handling, Validation
│   ├── models/        # Mongoose Schemas
│   ├── routes/        # Express routers
│   ├── utils/         # Helpers, seeders
│   ├── app.js         # Express app configuration
│   └── server.js      # Server entry point
├── .env.example       # Example environment variables
└── package.json       # Dependencies
```

## Setup & Running

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Environment Setup**:
   Create a `.env` file based on `.env.example`.
3. **Database Seeding**:
   ```bash
   npm run seed
   ```
4. **Start Development Server**:
   ```bash
   npm run dev
   ```

## Key API Endpoints
- **Auth**: `/api/v1/auth/register`, `/api/v1/auth/login`
- **Activities**: `/api/v1/activities` (GET/POST)
- **Events**: `/api/v1/events` (GET/POST)
- **Bookings**: `/api/v1/bookings` (GET/POST)
- **Discovery**: `/api/v1/discovery/nearby`, `/api/v1/discovery/saved`

For full details, please review the respective router files in `src/routes/`.
