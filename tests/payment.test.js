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

describe("Payment API Tests", () => {

    test("Create payment should reject missing token", async () => {
        const response = await request(app)
            .post("/api/payments/create")
            .send({});

        expect(response.status).toBe(401);
        expect(response.body.success).toBe(false);
    });

    test("Create payment should reject missing order ID", async () => {
        const response = await request(app)
            .post("/api/payments/create")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({});

        expect(response.status).toBe(400);
        expect(response.body.message).toBe("Order ID is required");
    });

    test("Admin should not create customer payment", async () => {
        const response = await request(app)
            .post("/api/payments/create")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({
                orderId: "test-order-id"
            });

        expect(response.status).toBe(403);
        expect(response.body.success).toBe(false);
    });

    test("Update payment should reject invalid status", async () => {
        const response = await request(app)
            .patch("/api/payments/test-payment-id/status")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({
                status: "PENDING"
            });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe("Invalid payment status");
    });

    test("Customer should not update payment status", async () => {
        const response = await request(app)
            .patch("/api/payments/test-payment-id/status")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                status: "SUCCESS"
            });

        expect(response.status).toBe(403);
        expect(response.body.success).toBe(false);
    });

});
