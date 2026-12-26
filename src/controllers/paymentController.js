const crypto = require("crypto");
const prisma = require("../config/database");

// =====================================
// CREATE PAYMENT
// =====================================

const createPayment = async (req, res) => {
    try {
        const { orderId } = req.body;

        if (!orderId) {
            return res.status(400).json({
                success: false,
                message: "Order ID is required"
            });
        }

        const order = await prisma.order.findFirst({
            where: {
                id: orderId,
                customerId: req.user.userId
            }
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        if (order.status === "CANCELLED") {
            return res.status(400).json({
                success: false,
                message: "Payment is not allowed for cancelled orders"
            });
        }

        const existingPayment = await prisma.payment.findUnique({
            where: { orderId }
        });

        if (existingPayment) {
            return res.status(409).json({
                success: false,
                message: "Payment already exists for this order",
                payment: existingPayment
            });
        }

        const payment = await prisma.payment.create({
            data: {
                orderId,
                amount: order.totalAmount,
                status: "PENDING"
            }
        });

        return res.status(201).json({
            success: true,
            message: "Payment initiated successfully",
            payment
        });

    } catch (error) {
        console.error("CREATE PAYMENT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to initiate payment"
        });
    }
};


// =====================================
// UPDATE PAYMENT STATUS
// =====================================

const updatePaymentStatus = async (req, res) => {
    try {
        const { paymentId } = req.params;
        const { status } = req.body;

        const allowedStatuses = ["SUCCESS", "FAILED"];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment status"
            });
        }

        const payment = await prisma.payment.findUnique({
            where: { id: paymentId },
            include: { order: true }
        });

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Payment not found"
            });
        }

        if (payment.status !== "PENDING") {
            return res.status(400).json({
                success: false,
                message: "Only pending payments can be updated"
            });
        }

        if (
            status === "SUCCESS" &&
            payment.order.status !== "PLACED"
        ) {
            return res.status(400).json({
                success: false,
                message: "Payment cannot be completed for this order"
            });
        }

        const result = await prisma.$transaction(async (tx) => {
            const updatedPayment = await tx.payment.update({
                where: { id: paymentId },
                data: {
                    status,
                    transactionId: `TXN-${Date.now()}`
                }
            });

            let updatedOrder = payment.order;

            if (status === "SUCCESS") {
                updatedOrder = await tx.order.update({
                    where: { id: payment.orderId },
                    data: { status: "CONFIRMED" }
                });
            }

            return {
                payment: updatedPayment,
                order: updatedOrder
            };
        });

        return res.status(200).json({
            success: true,
            message: status === "SUCCESS"
                ? "Payment successful and order confirmed"
                : "Payment marked as failed",
            payment: result.payment,
            order: result.order
        });

    } catch (error) {
        console.error("UPDATE PAYMENT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update payment status"
        });
    }
};


// =====================================
// PAYMENT WEBHOOK
// =====================================

const paymentWebhook = async (req, res) => {
    try {
        const signatureHeader = req.headers["x-signature"];
        const webhookSecret = process.env.PAYMENT_WEBHOOK_SECRET;

        if (!webhookSecret) {
            return res.status(500).json({
                success: false,
                message: "Webhook secret is not configured"
            });
        }

        if (!signatureHeader || !req.rawBody) {
            return res.status(400).json({
                success: false,
                message: "Missing webhook signature or raw body"
            });
        }

        // Parse signature
        const parts = {};

        signatureHeader.split(",").forEach((part) => {
            const [key, value] = part.trim().split("=");
            if (key && value) {
                parts[key] = value;
            }
        });

        const timestamp = parts.t;
        const receivedSignature = parts.v1;

        if (!timestamp || !receivedSignature) {
            return res.status(401).json({
                success: false,
                message: "Invalid signature format"
            });
        }

        // Reject old or future timestamps (5-minute tolerance)
        const timestampNumber = Number(timestamp);
        const currentTimestamp = Math.floor(Date.now() / 1000);

        if (
            !Number.isFinite(timestampNumber) ||
            Math.abs(currentTimestamp - timestampNumber) > 300
        ) {
            return res.status(401).json({
                success: false,
                message: "Webhook timestamp expired"
            });
        }

        // Verify HMAC-SHA256 signature
        const signedPayload = `${timestamp}.${req.rawBody.toString("utf8")}`;

        const expectedSignature = crypto
            .createHmac("sha256", webhookSecret)
            .update(signedPayload)
            .digest("hex");

        const receivedBuffer = Buffer.from(receivedSignature, "hex");
        const expectedBuffer = Buffer.from(expectedSignature, "hex");

        if (
            receivedBuffer.length !== expectedBuffer.length ||
            !crypto.timingSafeEqual(receivedBuffer, expectedBuffer)
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid webhook signature"
            });
        }

        // Validate event
        const event = req.body;

        if (
            !event ||
            !event.id ||
            event.type !== "payment.succeeded" ||
            !event.data ||
            !event.data.order_id ||
            typeof event.data.amount !== "number"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment webhook event"
            });
        }

        // Check duplicate event ID
        const existingEvent = await prisma.payment.findUnique({
            where: {
                transactionId: event.id
            }
        });

        if (existingEvent) {
            if (existingEvent.orderId === event.data.order_id) {
                return res.status(200).json({
                    success: true,
                    message: "Webhook event already processed"
                });
            }

            return res.status(409).json({
                success: false,
                message: "Webhook event ID already used"
            });
        }

        // Find payment
        const payment = await prisma.payment.findUnique({
            where: {
                orderId: event.data.order_id
            },
            include: {
                order: true
            }
        });

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Payment not found"
            });
        }

        // Verify payment amount
        if (Number(payment.amount) !== event.data.amount) {
            return res.status(400).json({
                success: false,
                message: "Payment amount mismatch"
            });
        }

        if (payment.status !== "PENDING") {
            return res.status(409).json({
                success: false,
                message: "Payment is already processed"
            });
        }

        if (payment.order.status !== "PLACED") {
            return res.status(409).json({
                success: false,
                message: "Order cannot be confirmed"
            });
        }

        // Update payment and order atomically
        const result = await prisma.$transaction(async (tx) => {

            const updated = await tx.payment.updateMany({
                where: {
                    id: payment.id,
                    status: "PENDING"
                },
                data: {
                    status: "SUCCESS",
                    transactionId: event.id
                }
            });

            if (updated.count !== 1) {
                throw new Error("Payment already processed");
            }

            const orderUpdate = await tx.order.updateMany({
                where: {
                    id: payment.orderId,
                    status: "PLACED"
                },
                data: {
                    status: "CONFIRMED"
                }
            });

            if (orderUpdate.count !== 1) {
                throw new Error("Order status changed");
            }

            const updatedPayment = await tx.payment.findUnique({
                where: { id: payment.id }
            });

            const updatedOrder = await tx.order.findUnique({
                where: { id: payment.orderId }
            });

            return {
                payment: updatedPayment,
                order: updatedOrder
            };
        });

        return res.status(200).json({
            success: true,
            message: "Payment webhook processed successfully",
            payment: result.payment,
            order: result.order
        });

    } catch (error) {
        console.error("PAYMENT WEBHOOK ERROR:", error);

        if (error.code === "P2002") {
            return res.status(200).json({
                success: true,
                message: "Duplicate webhook event"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to process payment webhook"
        });
    }
};


// =====================================
// GET PAYMENT DETAILS
// =====================================

const getPaymentDetails = async (req, res) => {
    try {
        const { orderId } = req.params;

        const payment = await prisma.payment.findFirst({
            where: {
                orderId,
                order: {
                    customerId: req.user.userId
                }
            }
        });

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Payment not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Payment details fetched successfully",
            payment
        });

    } catch (error) {
        console.error("GET PAYMENT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch payment details"
        });
    }
};


// =====================================
// EXPORT CONTROLLERS
// =====================================

module.exports = {
    createPayment,
    updatePaymentStatus,
    paymentWebhook,
    getPaymentDetails
};