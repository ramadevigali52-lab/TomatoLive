const express = require("express");
const router = express.Router();

const locationController = require("../controllers/locationController");

const {
    authenticateUser,
    authorizeRoles
} = require("../middleware/authMiddleware");

// =====================================
// RIDER: UPDATE LIVE LOCATION
// =====================================

router.patch(
    "/update",
    authenticateUser,
    authorizeRoles("RIDER"),
    locationController.updateRiderLocation
);

// =====================================
// CUSTOMER: GET ORDER TRACKING
// =====================================

router.get(
    "/track/:orderId",
    authenticateUser,
    authorizeRoles("CUSTOMER"),
    locationController.getOrderTracking
);

module.exports = router;
