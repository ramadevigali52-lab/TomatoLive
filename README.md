# Tomato Live – Order Dispatch and Live Tracking Backend

Tomato Live is a backend application for managing food orders, restaurant operations, delivery rider assignment, and real-time order tracking.

The system supports role-based authentication, order lifecycle management, automatic rider dispatch, payment management, and live rider location updates.

## Features

- User registration and login using JWT authentication.
- Role-based access for Customers, Restaurants, Riders, and Admins.
- Order creation with idempotency protection.
- Restaurant order confirmation and preparation workflow.
- Automatic rider assignment using BullMQ and Redis.
- Nearest available rider selection using the Haversine distance formula.
- Rider pickup and delivery management.
- REST API for order tracking.
- Real-time GPS updates using Socket.IO.
- Payment status management.
- Customer support ticket management.

## Technology Stack

| Component | Technology |
|---|---|
| Runtime | Node.js |
| Backend | Express.js |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JWT |
| Password Hashing | bcryptjs |
| Job Queue | BullMQ |
| Queue Storage | Redis |
| Real-time Communication | Socket.IO |
| Validation | Zod |
| Testing | Jest, Supertest |

## Project Structure

```text
TomatoLive/
├── prisma/
│   ├── migrations/
│   └── schema.prisma
├── scripts/
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── workers/
│   ├── socket.js
│   ├── app.js
│   └── server.js
├── tests/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Requirements

Install the following before running the project:

- Node.js
- npm
- PostgreSQL
- Redis-compatible server (Redis or Memurai)

## Installation and Setup

### 1. Clone the repository

```bash
git clone <your-github-repository-url>
cd TomatoLive
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root using `.env.example` as a reference.

Configure:

```env
PORT=5000
DATABASE_URL="postgresql://USERNAME:PASSWORD@localhost:5432/tomatolive"
JWT_SECRET=your_secure_secret
JWT_EXPIRES_IN=1d
REDIS_URL=redis://127.0.0.1:6379
```

Replace the example database credentials and JWT secret with your own values.

Never commit your actual `.env` file.

### 4. Configure PostgreSQL

Create the PostgreSQL database and configure `DATABASE_URL` with the correct credentials.

Apply database migrations:

```bash
npx prisma migrate deploy
```

Generate the Prisma Client:

```bash
npx prisma generate
```

### 5. Start Redis

Ensure your Redis-compatible service is running and accessible using the configured `REDIS_URL`.

### 6. Start the backend

Development:

```bash
npm run dev
```

Production-style start:

```bash
npm start
```

The backend runs at:

```text
http://localhost:5000
```

Health check:

```text
GET /api/health
```

## API Endpoints

Base URL:

```text
http://localhost:5000/api
```

All protected endpoints require:

```text
Authorization: Bearer <JWT_TOKEN>
```

### Authentication – `/auth`

| Method | Endpoint | Access |
|---|---|---|
| POST | `/register` | Public |
| POST | `/login` | Public |
| GET | `/profile` | Authenticated |
| GET | `/test` | Public |
| GET | `/admin` | Admin |

### Orders – `/orders`

| Method | Endpoint | Access |
|---|---|---|
| POST | `/` | Customer |
| GET | `/` | Admin |
| POST | `/:id/status` | Restaurant, Rider, Admin |

Order creation requires an `Idempotency-Key` header.

### Restaurants – `/restaurants`

| Method | Endpoint | Access |
|---|---|---|
| GET | `/` | Public |
| GET | `/:restaurantId` | Public |
| POST | `/create` | Admin |
| GET | `/orders` | Restaurant |
| PATCH | `/orders/:orderId/confirm` | Restaurant |
| PATCH | `/orders/:orderId/prepare` | Restaurant |
| PATCH | `/orders/:orderId/ready` | Restaurant |

Marking an order ready triggers automatic dispatch.

### Riders – `/riders`

| Method | Endpoint | Access |
|---|---|---|
| POST | `/assign` | Admin |
| GET | `/orders` | Rider |
| PATCH | `/orders/:orderId/pickup` | Rider |
| PATCH | `/orders/:orderId/deliver` | Rider |

### Location Tracking – `/locations`

| Method | Endpoint | Access |
|---|---|---|
| PATCH | `/update` | Rider |
| GET | `/track/:orderId` | Customer |

### Payments – `/payments`

| Method | Endpoint | Access |
|---|---|---|
| POST | `/create` | Customer |
| PATCH | `/:paymentId/status` | Admin |
| GET | `/:orderId` | Customer |

### Support – `/support`

| Method | Endpoint | Access |
|---|---|---|
| POST | `/` | Customer |
| GET | `/my-tickets` | Customer |
| GET | `/` | Admin |
| PATCH | `/:ticketId/status` | Admin |

## Order Lifecycle

Orders follow this lifecycle:

```text
PLACED
   |
   v
CONFIRMED
   |
   v
PREPARING
   |
   v
READY_FOR_PICKUP
   |
   v
PICKED_UP
   |
   v
DELIVERED
```

Orders may also be cancelled where permitted by the order status rules.

## Automatic Rider Dispatch

When a restaurant marks an order as ready:

1. The backend adds a dispatch job to BullMQ.
2. Redis stores and manages the job.
3. The dispatch worker processes the job.
4. It finds online riders with available location coordinates.
5. Riders with active orders are excluded.
6. The Haversine formula calculates distances from the restaurant.
7. The nearest eligible rider is assigned to the order.

Failed dispatch jobs can be retried according to the configured BullMQ retry policy.

## Real-Time Order Tracking

Tomato Live uses Socket.IO for live rider tracking.

- Customers authenticate and join their authorized order tracking room.
- Riders authenticate and send GPS location updates.
- The server verifies rider assignment and order status.
- Updated coordinates are stored in PostgreSQL.
- Location updates are broadcast to the customer's tracking room.

Socket events:

| Event | Purpose |
|---|---|
| `join-order` | Customer joins an authorized order room |
| `rider-location-update` | Rider sends GPS coordinates |
| `rider-location-updated` | Customer receives updated rider location |

## Testing

Run the automated test suite:

```bash
npm test
```

The project has automated tests for authentication, server health, orders, dispatch, and payments.

## Database Models

The Prisma schema includes:

- User
- Restaurant
- Rider
- Order
- Payment
- SupportTicket

## Security

- JWT-based authentication.
- Role-based authorization.
- Password hashing with bcryptjs.
- Protected customer and rider operations.
- Order ownership checks.
- Environment-based secret configuration.
- Idempotency protection for order creation.

## Future Improvements

- GPS location freshness validation.
- Stronger concurrency control for rider assignment.
- Automatic re-dispatch when riders become available.
- Production-specific Socket.IO CORS configuration.
- Centralized error handling and monitoring.

## Project Status

Tomato Live is a backend project demonstrating food-order management, asynchronous rider dispatch, and real-time delivery tracking.