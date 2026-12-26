const express = require("express");
const router = express.Router();

const restaurantController = require("../controllers/restaurantController");

const {
    authenticateUser,
    authorizeRoles
} = require("../middleware/authMiddleware");

/**
 * @swagger
 * tags:
 *   name: Restaurants
 *   description: Restaurant and restaurant order management APIs
 */

/**
 * @swagger
 * /api/restaurants:
 *   get:
 *     summary: Get all restaurants
 *     tags: [Restaurants]
 *     responses:
 *       200:
 *         description: Restaurants retrieved successfully
 */
router.get("/", restaurantController.getAllRestaurants);

/**
 * @swagger
 * /api/restaurants/orders:
 *   get:
 *     summary: Get restaurant orders
 *     tags: [Restaurants]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Restaurant orders retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Restaurant access required
 */
router.get(
    "/orders",
    authenticateUser,
    authorizeRoles("RESTAURANT"),
    restaurantController.getRestaurantOrders
);

/**
 * @swagger
 * /api/restaurants/orders/{orderId}/confirm:
 *   patch:
 *     summary: Confirm restaurant order
 *     tags: [Restaurants]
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
 *         description: Order confirmed successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Order not found
 */
router.patch(
    "/orders/:orderId/confirm",
    authenticateUser,
    authorizeRoles("RESTAURANT"),
    restaurantController.confirmRestaurantOrder
);

/**
 * @swagger
 * /api/restaurants/orders/{orderId}/prepare:
 *   patch:
 *     summary: Start preparing restaurant order
 *     tags: [Restaurants]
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
 *         description: Order preparation started
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Order not found
 */
router.patch(
    "/orders/:orderId/prepare",
    authenticateUser,
    authorizeRoles("RESTAURANT"),
    restaurantController.startPreparingOrder
);

/**
 * @swagger
 * /api/restaurants/orders/{orderId}/ready:
 *   patch:
 *     summary: Mark order ready for pickup
 *     tags: [Restaurants]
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
 *         description: Order ready for pickup
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Order not found
 */
router.patch(
    "/orders/:orderId/ready",
    authenticateUser,
    authorizeRoles("RESTAURANT"),
    restaurantController.markOrderReady
);

/**
 * @swagger
 * /api/restaurants/{restaurantId}:
 *   get:
 *     summary: Get restaurant by ID
 *     tags: [Restaurants]
 *     parameters:
 *       - in: path
 *         name: restaurantId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Restaurant details retrieved
 *       404:
 *         description: Restaurant not found
 */
router.get(
    "/:restaurantId",
    restaurantController.getRestaurantById
);

/**
 * @swagger
 * /api/restaurants/create:
 *   post:
 *     summary: Create restaurant (Admin only)
 *     tags: [Restaurants]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Restaurant created successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin access required
 */
router.post(
    "/create",
    authenticateUser,
    authorizeRoles("ADMIN"),
    restaurantController.createRestaurant
);

module.exports = router;