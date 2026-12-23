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
    getPaymentDetails
};
