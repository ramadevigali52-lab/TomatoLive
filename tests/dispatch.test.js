require("dotenv").config();

const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../src/app");

const adminToken = jwt.sign(
    {
        userId: "test-admin-id",
        role: "ADMIN"
    },
    process.env.JWT_SECRET
);

const customerToken = jwt.sign(
    {
        userId: "test-customer-id",
        role: "CUSTOMER"
    },
    process.env.JWT_SECRET
);

const riderToken = jwt.sign(
    {
        userId: "test-rider-id",
        role: "RIDER",
        phone: "9999999999"
    },
    process.env.JWT_SECRET
);

describe("Rider Dispatch API Tests", () => {

    test("Assign rider should reject missing token", async () => {
        const response = await request(app)
            .post("/api/riders/assign")
            .send({});

        expect(response.status).toBe(401);
        expect(response.body.success).toBe(false);
    });

    test("Customer should not assign rider", async () => {
        const response = await request(app)
            .post("/api/riders/assign")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                orderId: "test-order-id",
                riderId: "test-rider-id"
            });

        expect(response.status).toBe(403);
        expect(response.body.success).toBe(false);
    });

    test("Admin assignment should reject missing fields", async () => {
        const response = await request(app)
            .post("/api/riders/assign")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({});

        expect(response.status).toBe(400);
        expect(response.body.message).toBe(
            "Order ID and Rider ID are required"
        );
    });

    test("Customer should not access rider orders", async () => {
        const response = await request(app)
            .get("/api/riders/orders")
            .set("Authorization", `Bearer ${customerToken}`);

        expect(response.status).toBe(403);
        expect(response.body.success).toBe(false);
    });

    test("Customer should not pickup an order", async () => {
        const response = await request(app)
            .patch("/api/riders/orders/test-order-id/pickup")
            .set("Authorization", `Bearer ${customerToken}`);

        expect(response.status).toBe(403);
        expect(response.body.success).toBe(false);
    });

    test("Customer should not complete delivery", async () => {
        const response = await request(app)
            .patch("/api/riders/orders/test-order-id/deliver")
            .set("Authorization", `Bearer ${customerToken}`);

        expect(response.status).toBe(403);
        expect(response.body.success).toBe(false);
    });

});
