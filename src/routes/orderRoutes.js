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

// =====================================
// GET ALL ORDERS (ADMIN)
// =====================================

router.get(
    "/",
    authenticateUser,
    authorizeRoles("ADMIN"),
    getAllOrders
);

// =====================================
// CREATE ORDER (CUSTOMER)
// =====================================

router.post(
    "/",
    authenticateUser,
    authorizeRoles("CUSTOMER"),
    createOrder
);

// =====================================
// UPDATE ORDER STATUS
// =====================================

router.post(
    "/:id/status",
    authenticateUser,
    authorizeRoles("RESTAURANT", "RIDER", "ADMIN"),
    updateOrderStatus
);

module.exports = router;