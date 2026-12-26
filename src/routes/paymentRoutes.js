const express = require("express");
const router = express.Router();

const paymentController = require("../controllers/paymentController");
const authMiddleware = require("../middleware/authMiddleware");

/**
 * @swagger
 * tags:
 *   name: Payments
 *   description: Payment management APIs
 */

/**
 * @swagger
 * /api/payments/webhook:
 *   post:
 *     summary: Process signed payment webhook
 *     tags: [Payments]
 *     parameters:
 *       - in: header
 *         name: X-Signature
 *         required: true
 *         schema:
 *           type: string
 *         example: t=1700000000,v1=signature
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               id:
 *                 type: string
 *               type:
 *                 type: string
 *                 example: payment.succeeded
 *               data:
 *                 type: object
 *                 properties:
 *                   order_id:
 *                     type: string
 *                   amount:
 *                     type: number
 *     responses:
 *       200:
 *         description: Webhook processed successfully
 *       401:
 *         description: Invalid signature
 *       404:
 *         description: Payment not found
 */
router.post("/webhook", paymentController.paymentWebhook);

/**
 * @swagger
 * /api/payments/create:
 *   post:
 *     summary: Create payment for an order
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               orderId:
 *                 type: string
 *     responses:
 *       201:
 *         description: Payment created successfully
 */
router.post(
    "/create",
    authMiddleware.authenticateUser,
    authMiddleware.authorizeRoles("CUSTOMER"),
    paymentController.createPayment
);

/**
 * @swagger
 * /api/payments/{paymentId}/status:
 *   patch:
 *     summary: Update payment status (Admin only)
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 */
router.patch(
    "/:paymentId/status",
    authMiddleware.authenticateUser,
    authMiddleware.authorizeRoles("ADMIN"),
    paymentController.updatePaymentStatus
);

/**
 * @swagger
 * /api/payments/{orderId}:
 *   get:
 *     summary: Get payment details for an order
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 */
router.get(
    "/:orderId",
    authMiddleware.authenticateUser,
    authMiddleware.authorizeRoles("CUSTOMER"),
    paymentController.getPaymentDetails
);

module.exports = router;