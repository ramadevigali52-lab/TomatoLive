require("dotenv").config();

const request = require("supertest");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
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

const webhookSecret = process.env.PAYMENT_WEBHOOK_SECRET;

const createSignature = (body, timestamp) => {
    const rawBody = JSON.stringify(body);

    const signature = crypto
        .createHmac("sha256", webhookSecret)
        .update(`${timestamp}.${rawBody}`)
        .digest("hex");

    return `t=${timestamp},v1=${signature}`;
};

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

    // =====================================
    // PAYMENT WEBHOOK TESTS
    // =====================================

    test("Webhook should reject missing signature", async () => {
        const response = await request(app)
            .post("/api/payments/webhook")
            .send({
                id: "evt_test_001",
                type: "payment.succeeded",
                data: {
                    order_id: "test-order",
                    amount: 250
                }
            });

        expect(response.status).toBe(400);
        expect(response.body.success).toBe(false);
    });

    test("Webhook should reject invalid signature", async () => {
        const timestamp = Math.floor(Date.now() / 1000);

        const response = await request(app)
            .post("/api/payments/webhook")
            .set("X-Signature", `t=${timestamp},v1=invalidsignature`)
            .send({
                id: "evt_test_002",
                type: "payment.succeeded",
                data: {
                    order_id: "test-order",
                    amount: 250
                }
            });

        expect(response.status).toBe(401);
        expect(response.body.success).toBe(false);
    });

    test("Webhook should reject expired timestamp", async () => {
        const timestamp = Math.floor(Date.now() / 1000) - 600;

        const body = {
            id: "evt_test_003",
            type: "payment.succeeded",
            data: {
                order_id: "test-order",
                amount: 250
            }
        };

        const signature = createSignature(body, timestamp);

        const response = await request(app)
            .post("/api/payments/webhook")
            .set("X-Signature", signature)
            .send(body);

        expect(response.status).toBe(401);
        expect(response.body.message).toBe("Webhook timestamp expired");
    });

});