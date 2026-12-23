const express = require("express");
const router = express.Router();

const restaurantController = require("../controllers/restaurantController");

const {
    authenticateUser,
    authorizeRoles
} = require("../middleware/authMiddleware");


// =====================================
// PUBLIC RESTAURANT ROUTES
// =====================================

router.get("/", restaurantController.getAllRestaurants);


// =====================================
// RESTAURANT ORDER MANAGEMENT
// =====================================

router.get(
    "/orders",
    authenticateUser,
    authorizeRoles("RESTAURANT"),
    restaurantController.getRestaurantOrders
);


router.patch(
    "/orders/:orderId/confirm",
    authenticateUser,
    authorizeRoles("RESTAURANT"),
    restaurantController.confirmRestaurantOrder
);


router.patch(
    "/orders/:orderId/prepare",
    authenticateUser,
    authorizeRoles("RESTAURANT"),
    restaurantController.startPreparingOrder
);


router.patch(
    "/orders/:orderId/ready",
    authenticateUser,
    authorizeRoles("RESTAURANT"),
    restaurantController.markOrderReady
);


// =====================================
// GET RESTAURANT BY ID
// =====================================

router.get(
    "/:restaurantId",
    restaurantController.getRestaurantById
);


// =====================================
// CREATE RESTAURANT - ADMIN ONLY
// =====================================

router.post(
    "/create",
    authenticateUser,
    authorizeRoles("ADMIN"),
    restaurantController.createRestaurant
);


module.exports = router;