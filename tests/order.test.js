require("dotenv").config();

const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../src/app");

const customerToken = jwt.sign(
    {
        userId: "test-customer-id",
        role: "CUSTOMER"
    },
    process.env.JWT_SECRET
);

const adminToken = jwt.sign(
    {
        userId: "test-admin-id",
        role: "ADMIN"
    },
    process.env.JWT_SECRET
);

describe("Order API Tests", () => {

    test("Order creation should reject missing token", async () => {
        const response = await request(app)
            .post("/api/orders")
            .send({});

        expect(response.status).toBe(401);
        expect(response.body.success).toBe(false);
    });

    test("Order creation should reject missing idempotency key", async () => {
        const response = await request(app)
            .post("/api/orders")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                restaurantId: "test-restaurant-id",
                totalAmount: 250,
                deliveryLat: 17.385,
                deliveryLng: 78.486
            });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe(
            "Idempotency-Key header is required"
        );
    });

    test("Order creation should reject invalid amount", async () => {
        const response = await request(app)
            .post("/api/orders")
            .set("Authorization", `Bearer ${customerToken}`)
            .set("Idempotency-Key", "test-order-key-001")
            .send({
                restaurantId: "test-restaurant-id",
                totalAmount: -100,
                deliveryLat: 17.385,
                deliveryLng: 78.486
            });

        expect(response.status).toBe(400);
        expect(response.body.success).toBe(false);
    });

    test("Order status update should reject invalid status", async () => {
        const response = await request(app)
            .post("/api/orders/test-order-id/status")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({
                status: "INVALID_STATUS"
            });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe("Invalid order status");
    });

    test("Customer should not access all orders", async () => {
        const response = await request(app)
            .get("/api/orders")
            .set("Authorization", `Bearer ${customerToken}`);

        expect(response.status).toBe(403);
        expect(response.body.success).toBe(false);
    });

});
