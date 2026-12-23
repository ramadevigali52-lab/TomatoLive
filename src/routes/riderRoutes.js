const express = require("express");
const router = express.Router();

// Import Rider Controllers
const {
    assignRider,
    getRiderOrders,
    pickupOrder,
    completeDelivery
} = require("../controllers/riderController");

// Import Authentication Middleware
const {
    authenticateUser,
    authorizeRoles
} = require("../middleware/authMiddleware");

// =====================================
// ADMIN - ASSIGN RIDER TO ORDER
// POST /api/riders/assign
// =====================================

router.post(
    "/assign",
    authenticateUser,
    authorizeRoles("ADMIN"),
    assignRider
);

// =====================================
// RIDER - VIEW ASSIGNED ORDERS
// GET /api/riders/orders
// =====================================

router.get(
    "/orders",
    authenticateUser,
    authorizeRoles("RIDER"),
    getRiderOrders
);

// =====================================
// RIDER - PICKUP ORDER
// PATCH /api/riders/orders/:orderId/pickup
// =====================================

router.patch(
    "/orders/:orderId/pickup",
    authenticateUser,
    authorizeRoles("RIDER"),
    pickupOrder
);

// =====================================
// RIDER - COMPLETE DELIVERY
// PATCH /api/riders/orders/:orderId/deliver
// =====================================

router.patch(
    "/orders/:orderId/deliver",
    authenticateUser,
    authorizeRoles("RIDER"),
    completeDelivery
);

// =====================================
// EXPORT ROUTER
// =====================================

module.exports = router;