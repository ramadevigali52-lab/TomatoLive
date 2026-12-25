# Tomato Live – Order Dispatch and Live Tracking Backend

## Project Overview

Tomato Live is a backend application for managing food orders, restaurant operations, delivery rider assignment, and real-time order tracking.

The system supports role-based authentication, order lifecycle management, automatic rider dispatch, payment management, and live rider location updates.

## Features

- User registration and login using JWT authentication.
- Role-based access for Customers, Restaurants, Riders, and Admins.
- Order creation with idempotency protection.
- Restaurant order confirmation and preparation workflow.
- Automatic rider dispatch using BullMQ and Redis.
- Nearest available rider selection using Haversine distance calculation.
- Rider pickup and delivery management.
- Real-time rider location updates using Socket.IO.
- Order tracking through REST APIs.
- Payment status management.
- Customer support ticket management.

## Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | Backend runtime |
| Express.js | REST API framework |
| PostgreSQL | Database |
| Prisma ORM | Database access |
| JWT | Authentication |
| bcryptjs | Password hashing |
| BullMQ | Background job processing |
| Redis | Job queue |
| Socket.IO | Real-time communication |
| Zod | Request validation |
| Jest | Automated testing |
| Supertest | API testing |

## Project Structure

```text
TomatoLive/
├── prisma/
│   └── schema.prisma
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── workers/
│   ├── sockets/
│   └── server.js
├── tests/
│   ├── auth.test.js
│   ├── dispatch.test.js
│   ├── order.test.js
│   ├── payment.test.js
│   └── server.test.js
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── ARCHITECTURE.md
```

## Installation and Setup

### Prerequisites

- Node.js
- PostgreSQL
- Redis
- npm

### 1. Clone the Repository

```bash
git clone https://github.com/ramadevigali52-lab/TomatoLive.git
cd TomatoLive
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the project root using `.env.example`.

```env
PORT=5000
DATABASE_URL="postgresql://USERNAME:PASSWORD@localhost:5432/tomatolive"
JWT_SECRET=replace_with_a_long_random_secret
REDIS_URL=redis://127.0.0.1:6379
JWT_EXPIRES_IN=1d
```

Replace the example database credentials and JWT secret with your local configuration.

### 4. Generate Prisma Client

```bash
npx prisma generate
```

### 5. Run Database Migrations

```bash
npx prisma migrate dev
```

### 6. Start Redis

Make sure the Redis server is running.

### 7. Start the Application

Development:

```bash
npm run dev
```

Production:

```bash
npm start
```

The backend runs at:

http://localhost:5000

### Health Check

```http
GET /api/health
```

## API Endpoints

### Authentication

Base route: `/api/auth`

| Method | Endpoint | Description |
|---|---|---|
| POST | `/register` | Register a user |
| POST | `/login` | Login |
| GET | `/profile` | Get user profile |
| GET | `/test` | Test authentication |
| GET | `/admin` | Admin access |

### Orders

Base route: `/api/orders`

| Method | Endpoint | Description |
|---|---|---|
| POST | `/` | Create an order |
| GET | `/` | Get orders |
| POST | `/:id/status` | Update order status |

Order creation requires an `Idempotency-Key` header.

### Restaurants

Base route: `/api/restaurants`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Get restaurants |
| GET | `/:restaurantId` | Get restaurant details |
| POST | `/create` | Create restaurant |
| GET | `/orders` | Get restaurant orders |
| PATCH | `/orders/:orderId/confirm` | Confirm order |
| PATCH | `/orders/:orderId/prepare` | Start preparation |
| PATCH | `/orders/:orderId/ready` | Mark order ready |

### Riders

Base route: `/api/riders`

| Method | Endpoint | Description |
|---|---|---|
| POST | `/assign` | Assign rider |
| GET | `/orders` | Get rider orders |
| PATCH | `/orders/:orderId/pickup` | Mark order picked up |
| PATCH | `/orders/:orderId/deliver` | Mark order delivered |

### Locations

Base route: `/api/locations`

| Method | Endpoint | Description |
|---|---|---|
| PATCH | `/update` | Update rider location |
| GET | `/track/:orderId` | Track order location |

### Payments

Base route: `/api/payments`

| Method | Endpoint | Description |
|---|---|---|
| POST | `/create` | Create payment |
| PATCH | `/:paymentId/status` | Update payment status |
| GET | `/:orderId` | Get payment details |

### Support

Base route: `/api/support`

| Method | Endpoint | Description |
|---|---|---|
| POST | `/` | Create support ticket |
| GET | `/my-tickets` | Get customer tickets |
| GET | `/` | Get support tickets |
| PATCH | `/:ticketId/status` | Update ticket status |

## Order Lifecycle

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

Orders can also be cancelled from eligible stages. Invalid status transitions are rejected.

## Automatic Rider Dispatch

1. Restaurant marks an order as ready for pickup.
2. A dispatch job is added to the BullMQ queue.
3. Redis manages the background job.
4. The dispatch worker retrieves the order.
5. Online and available riders are considered.
6. Rider distances are calculated using the Haversine formula.
7. The nearest eligible rider is selected.
8. The order is assigned to the selected rider.

Conditional order updates help prevent duplicate assignment of the same order.

## Real-Time Tracking

Socket.IO is used for real-time communication.

Riders can update their location, and customers can track their orders.

Location updates include:

- Rider ID
- Latitude
- Longitude
- Order ID

The REST tracking endpoint also provides order tracking information.

## Database Models

The application uses Prisma ORM with PostgreSQL.

Main database models:

- User
- Restaurant
- Rider
- Order
- Payment
- SupportTicket

These models maintain relationships between customers, restaurants, riders, orders, payments, and support tickets.

## Security

- JWT-based authentication.
- Password hashing using bcryptjs.
- Role-based authorization.
- Request validation using Zod.
- Protected API routes.
- Environment variables for sensitive configuration.
- `.env` excluded from Git.

## Testing

Run automated tests:

```bash
npm test -- --runInBand
```

### Latest Test Execution

| Test Suite | Result |
|---|---|
| Authentication | PASS |
| Orders | PASS |
| Dispatch | PASS |
| Payments | PASS |
| Server Health | PASS |

Test Summary:

- Test Suites: 5 passed
- Tests: 24 passed
- Failed: 0

## Feature Implementation Status

| Feature | Status |
|---|---|
| JWT Authentication | Implemented |
| Role-Based Authorization | Implemented |
| Order Creation and Idempotency | Implemented |
| Order Lifecycle Management | Implemented |
| Restaurant Order Management | Implemented |
| Automatic Rider Dispatch | Implemented |
| Nearest Rider Selection | Implemented |
| Rider Pickup and Delivery | Implemented |
| Real-Time Location Tracking | Implemented |
| Payment Status Management | Implemented |
| Customer Support Tickets | Implemented |

Feature implementation status is separate from automated test coverage.

## AI Usage Log

ChatGPT was used as a development assistance tool during this project.

AI assistance was used for:

- Understanding backend architecture and API design.
- Debugging and troubleshooting.
- Understanding authentication and authorization.
- Reviewing order lifecycle and dispatch logic.
- Assistance with test execution and documentation.
- Understanding technical decisions and trade-offs.

AI-generated suggestions were reviewed, tested, and understood before being included in the project.

## Future Improvements

- Improve rider assignment concurrency using atomic reservation.
- Add advanced location indexing for faster nearby rider searches.
- Integrate a real payment gateway.
- Add notification services.
- Improve monitoring and logging.
- Add more automated integration tests.

## Project Status

Tomato Live is a backend project demonstrating authentication, role-based access, order management, background job processing, rider dispatch, payment management, and real-time tracking.

The project includes API documentation, database models, setup instructions, and automated tests.