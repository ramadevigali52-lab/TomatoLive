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
 *                 example: "order-uuid"
 *     responses:
 *       201:
 *         description: Payment created successfully
 *       400:
 *         description: Invalid payment request
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Customer access required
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
 *     parameters:
 *       - in: path
 *         name: paymentId
 *         required: true
 *         schema:
 *           type: string
 *         description: Payment ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [SUCCESS, FAILED, REFUNDED]
 *     responses:
 *       200:
 *         description: Payment status updated
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin access required
 *       404:
 *         description: Payment not found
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
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *         description: Order ID
 *     responses:
 *       200:
 *         description: Payment details retrieved
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Customer access required
 *       404:
 *         description: Payment not found
 */
router.get(
    "/:orderId",
    authMiddleware.authenticateUser,
    authMiddleware.authorizeRoles("CUSTOMER"),
    paymentController.getPaymentDetails
);

module.exports = router;