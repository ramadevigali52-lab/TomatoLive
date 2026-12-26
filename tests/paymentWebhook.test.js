require("dotenv").config();

const crypto = require("crypto");
const request = require("supertest");

// Mock database before loading app
jest.mock("../src/config/database", () => ({
    payment: {
        findUnique: jest.fn()
    },
    $transaction: jest.fn()
}));

const prisma = require("../src/config/database");
const app = require("../src/app");

const SECRET = process.env.PAYMENT_WEBHOOK_SECRET;

describe("Payment Webhook Tests", () => {

    beforeEach(() => {
        jest.clearAllMocks();
    });

    test("Valid signature should process payment successfully", async () => {

        const timestamp = Math.floor(Date.now() / 1000);

        const body = {
            id: "evt_success_001",
            type: "payment.succeeded",
            data: {
                order_id: "test-order-001",
                amount: 250
            }
        };

        const rawBody = JSON.stringify(body);

        const signature = crypto
            .createHmac("sha256", SECRET)
            .update(`${timestamp}.${rawBody}`)
            .digest("hex");

        const payment = {
            id: "payment-001",
            orderId: "test-order-001",
            amount: 250,
            status: "PENDING",
            order: {
                id: "test-order-001",
                status: "PLACED"
            }
        };

        const updatedPayment = {
            ...payment,
            status: "SUCCESS",
            transactionId: body.id
        };

        const updatedOrder = {
            ...payment.order,
            status: "CONFIRMED"
        };

        prisma.payment.findUnique
            .mockResolvedValueOnce(null)
            .mockResolvedValueOnce(payment);

        prisma.$transaction.mockImplementation(async (callback) => {
            return callback({
                payment: {
                    updateMany: jest.fn().mockResolvedValue({ count: 1 }),
                    findUnique: jest.fn().mockResolvedValue(updatedPayment)
                },
                order: {
                    updateMany: jest.fn().mockResolvedValue({ count: 1 }),
                    findUnique: jest.fn().mockResolvedValue(updatedOrder)
                }
            });
        });

        const response = await request(app)
            .post("/api/payments/webhook")
            .set("X-Signature", `t=${timestamp},v1=${signature}`)
            .send(body);

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe(
            "Payment webhook processed successfully"
        );
        expect(response.body.payment.status).toBe("SUCCESS");
        expect(response.body.order.status).toBe("CONFIRMED");
    });

});