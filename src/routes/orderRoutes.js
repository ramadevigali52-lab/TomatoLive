const express = require("express");
const router = express.Router();

const {
    createOrder,
    updateOrderStatus,
    getAllOrders
} = require("../controllers/orderController");

const {
    authenticateUser,
    authorizeRoles
} = require("../middleware/authMiddleware");

/**
 * @swagger
 * tags:
 *   name: Orders
 *   description: Order management APIs
 */

/**
 * @swagger
 * /api/orders:
 *   get:
 *     summary: Get all orders (Admin only)
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Orders retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin access required
 */
router.get(
    "/",
    authenticateUser,
    authorizeRoles("ADMIN"),
    getAllOrders
);

/**
 * @swagger
 * /api/orders:
 *   post:
 *     summary: Create a new order (Customer only)
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: Idempotency-Key
 *         required: true
 *         schema:
 *           type: string
 *         description: Unique key to prevent duplicate orders
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - restaurantId
 *               - totalAmount
 *               - deliveryLat
 *               - deliveryLng
 *             properties:
 *               restaurantId:
 *                 type: string
 *               totalAmount:
 *                 type: number
 *                 example: 250
 *               deliveryLat:
 *                 type: number
 *                 example: 17.385
 *               deliveryLng:
 *                 type: number
 *                 example: 78.4867
 *     responses:
 *       201:
 *         description: Order created successfully
 *       200:
 *         description: Existing order returned for duplicate request
 *       400:
 *         description: Invalid input or missing idempotency key
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Customer access required
 *       500:
 *         description: Server error
 */
router.post(
    "/",
    authenticateUser,
    authorizeRoles("CUSTOMER"),
    createOrder
);

/**
 * @swagger
 * /api/orders/{id}/status:
 *   post:
 *     summary: Update order status
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Order ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum:
 *                   - CONFIRMED
 *                   - PREPARING
 *                   - READY_FOR_PICKUP
 *                   - PICKED_UP
 *                   - DELIVERED
 *                   - CANCELLED
 *     responses:
 *       200:
 *         description: Order status updated successfully
 *       400:
 *         description: Invalid status or transition
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: Order not found
 *       500:
 *         description: Server error
 */
router.post(
    "/:id/status",
    authenticateUser,
    authorizeRoles("RESTAURANT", "RIDER", "ADMIN"),
    updateOrderStatus
);

module.exports = router;