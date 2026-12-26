const express = require("express");
const router = express.Router();

const {
    assignRider,
    getRiderOrders,
    pickupOrder,
    completeDelivery,
    getRiderOffers,
    acceptRiderOffer
} = require("../controllers/riderController");

const {
    authenticateUser,
    authorizeRoles
} = require("../middleware/authMiddleware");

/**
 * @swagger
 * tags:
 *   name: Riders
 *   description: Rider management and delivery APIs
 */

/**
 * @swagger
 * /api/riders/assign:
 *   post:
 *     summary: Assign rider to an order (Admin only)
 *     tags: [Riders]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - orderId
 *               - riderId
 *             properties:
 *               orderId:
 *                 type: string
 *                 example: "04478dcf-2700-445f-b148-cb5edc27611b"
 *               riderId:
 *                 type: string
 *                 example: "YOUR_RIDER_ID"
 *     responses:
 *       200:
 *         description: Rider assigned successfully
 *       400:
 *         description: Order ID or Rider ID missing, or rider unavailable
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin access required
 *       409:
 *         description: Order unavailable or already assigned
 */
router.post(
    "/assign",
    authenticateUser,
    authorizeRoles("ADMIN"),
    assignRider
);

/**
 * @swagger
 * /api/riders/orders:
 *   get:
 *     summary: Get assigned rider orders
 *     tags: [Riders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Rider orders retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get(
    "/orders",
    authenticateUser,
    authorizeRoles("RIDER"),
    getRiderOrders
);

/**
 * @swagger
 * /api/riders/{id}/offers:
 *   get:
 *     summary: Get rider delivery offers
 *     tags: [Riders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Rider offers retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get(
    "/:id/offers",
    authenticateUser,
    authorizeRoles("RIDER"),
    getRiderOffers
);

/**
 * @swagger
 * /api/riders/{id}/offers/{offerId}/accept:
 *   post:
 *     summary: Accept rider delivery offer
 *     tags: [Riders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: offerId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Offer accepted successfully
 *       401:
 *         description: Unauthorized
 */
router.post(
    "/:id/offers/:offerId/accept",
    authenticateUser,
    authorizeRoles("RIDER"),
    acceptRiderOffer
);

/**
 * @swagger
 * /api/riders/orders/{orderId}/pickup:
 *   patch:
 *     summary: Mark order as picked up
 *     tags: [Riders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Order picked up successfully
 *       401:
 *         description: Unauthorized
 */
router.patch(
    "/orders/:orderId/pickup",
    authenticateUser,
    authorizeRoles("RIDER"),
    pickupOrder
);

/**
 * @swagger
 * /api/riders/orders/{orderId}/deliver:
 *   patch:
 *     summary: Complete order delivery
 *     tags: [Riders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Delivery completed successfully
 *       401:
 *         description: Unauthorized
 */
router.patch(
    "/orders/:orderId/deliver",
    authenticateUser,
    authorizeRoles("RIDER"),
    completeDelivery
);

module.exports = router;