# Tomato Live – System Architecture

## 1. Overview

Tomato Live follows a backend architecture built with Node.js and Express.js.

The application provides REST APIs for authentication, order management, restaurant operations, rider dispatch, payments, and customer support.

PostgreSQL stores application data, Prisma ORM handles database operations, Redis and BullMQ process background dispatch jobs, and Socket.IO supports real-time communication.

## 2. System Architecture Diagram

```mermaid
flowchart TD
    C[Customer]
    R[Restaurant]
    D[Delivery Rider]
    A[Admin]

    API[Express.js REST API]
    AUTH[Authentication and Authorization]
    CTRL[Controllers and Services]
    DB[(PostgreSQL Database)]
    PRISMA[Prisma ORM]
    QUEUE[BullMQ Queue]
    REDIS[(Redis)]
    WORKER[Dispatch Worker]
    SOCKET[Socket.IO]

    C --> API
    R --> API
    D --> API
    A --> API

    API --> AUTH
    AUTH --> CTRL
    CTRL --> PRISMA
    PRISMA --> DB

    CTRL --> QUEUE
    QUEUE --> REDIS
    REDIS --> WORKER
    WORKER --> PRISMA

    D --> SOCKET
    SOCKET --> C
```

## 3. Main Components

### Express.js API Layer

Handles incoming HTTP requests and routes them to the appropriate controllers.

### Authentication and Authorization

- JWT-based user authentication.
- Password hashing using bcryptjs.
- Role-based access control.
- Protected routes for authorized users.

### Controllers and Services

Handle application business logic, including:

- User registration and login.
- Order creation and status management.
- Restaurant order processing.
- Rider assignment.
- Payment management.
- Customer support tickets.

### Database Layer

PostgreSQL stores application information.

Prisma ORM manages database queries and relationships.

### Background Job Processing

BullMQ and Redis manage asynchronous rider dispatch jobs.

The dispatch worker processes jobs and identifies eligible nearby riders.

### Real-Time Communication

Socket.IO supports real-time rider location communication.

## 4. Database Design

The application uses the following main models:

| Model | Responsibility |
|---|---|
| User | Stores user information and roles |
| Restaurant | Stores restaurant details and location |
| Rider | Stores rider information, availability, and location |
| Order | Stores order details and lifecycle status |
| Payment | Stores payment information and status |
| SupportTicket | Stores customer support requests |

### Entity Relationships

- A customer can create multiple orders.
- A restaurant can receive multiple orders.
- A rider can be assigned multiple orders over time.
- An order can have one payment record.
- An order can have multiple support tickets.
- A customer can create multiple support tickets.
- A restaurant can optionally be linked to a user account.

## 5. Order Lifecycle

Orders follow a controlled state transition process.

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

Orders can also be cancelled from eligible stages.

Invalid status transitions are rejected by the application.

## 6. Rider Dispatch Workflow

1. A restaurant marks an order as ready for pickup.
2. The application adds a dispatch job to BullMQ.
3. Redis stores and manages the queued job.
4. The dispatch worker retrieves the order.
5. The worker checks online riders and their availability.
6. The Haversine formula calculates straight-line distances.
7. Eligible riders are sorted by distance.
8. The nearest eligible rider is selected.
9. The order is conditionally updated with the selected rider.

The worker processes jobs with configured retry attempts.

## 7. Idempotency

Order creation uses an `Idempotency-Key` header.

The application checks whether the key has already been used.

- Repeated requests from the same customer can return the existing order.
- Reuse of the same key by another customer is rejected.
- A unique database constraint helps protect against duplicate order creation.

This helps prevent duplicate orders when clients retry requests.

## 8. Real-Time Location Tracking

Riders can send location updates using the location functionality.

Socket.IO provides real-time communication, while REST endpoints support order tracking.

Location information includes:

- Rider ID
- Order ID
- Latitude
- Longitude

## 9. Technical Decisions and Trade-offs

### PostgreSQL

Selected for structured relational data and transaction support.

### Prisma ORM

Provides schema-based database access and simplifies database operations.

### JWT Authentication

Allows stateless authentication for protected API requests.

### Redis and BullMQ

Background processing keeps rider dispatch work separate from normal API request handling.

### Haversine Distance

Used to calculate straight-line distance between coordinates.

Trade-off: It does not calculate actual road distance, traffic conditions, or travel time.

### Conditional Rider Assignment

The order update checks that the order is still eligible and unassigned.

Trade-off: This protects against duplicate assignment of the same order, but does not fully guarantee that two different concurrent orders cannot select the same rider. Atomic rider reservation or database locking would strengthen this behavior.

## 10. Security Considerations

- Passwords are hashed before storage.
- JWT protects authenticated routes.
- Role-based authorization restricts access.
- Zod validates request data.
- Environment variables store sensitive configuration.
- `.env` files are excluded from Git.

## 11. Scalability and Future Improvements

- Implement atomic rider reservation.
- Add geospatial database indexing.
- Improve dispatch selection using road distance and traffic information.
- Add notification services.
- Introduce monitoring and structured logging.
- Expand automated integration and concurrency tests.

## 12. Conclusion

Tomato Live demonstrates a modular backend architecture combining REST APIs, relational database management, background job processing, authentication, rider dispatch, and real-time communication.

The architecture is designed to support the main food-ordering and delivery workflow while allowing future improvements in scalability and reliability.