const express = require("express");
const router = express.Router();

const locationController = require("../controllers/locationController");

const {
    authenticateUser,
    authorizeRoles
} = require("../middleware/authMiddleware");

/**
 * @swagger
 * tags:
 *   name: Location Tracking
 *   description: Rider live location and order tracking APIs
 */

/**
 * @swagger
 * /api/locations/update:
 *   patch:
 *     summary: Update rider live location
 *     tags: [Location Tracking]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - latitude
 *               - longitude
 *             properties:
 *               latitude:
 *                 type: number
 *                 example: 17.385
 *               longitude:
 *                 type: number
 *                 example: 78.4867
 *     responses:
 *       200:
 *         description: Rider location updated successfully
 *       400:
 *         description: Invalid location
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Rider access required
 */
router.patch(
    "/update",
    authenticateUser,
    authorizeRoles("RIDER"),
    locationController.updateRiderLocation
);

/**
 * @swagger
 * /api/locations/track/{orderId}:
 *   get:
 *     summary: Get order tracking details
 *     tags: [Location Tracking]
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
 *         description: Order tracking details retrieved
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Customer access required
 *       404:
 *         description: Order not found
 */
router.get(
    "/track/:orderId",
    authenticateUser,
    authorizeRoles("CUSTOMER"),
    locationController.getOrderTracking
);

module.exports = router;