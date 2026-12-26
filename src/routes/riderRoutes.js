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

// ADMIN - Assign rider
router.post(
    "/assign",
    authenticateUser,
    authorizeRoles("ADMIN"),
    assignRider
);

// RIDER - View assigned orders
router.get(
    "/orders",
    authenticateUser,
    authorizeRoles("RIDER"),
    getRiderOrders
);

// RIDER - View offers
router.get(
    "/:id/offers",
    authenticateUser,
    authorizeRoles("RIDER"),
    getRiderOffers
);

// RIDER - Accept offer
router.post(
    "/:id/offers/:offerId/accept",
    authenticateUser,
    authorizeRoles("RIDER"),
    acceptRiderOffer
);

// RIDER - Pickup order
router.patch(
    "/orders/:orderId/pickup",
    authenticateUser,
    authorizeRoles("RIDER"),
    pickupOrder
);

// RIDER - Complete delivery
router.patch(
    "/orders/:orderId/deliver",
    authenticateUser,
    authorizeRoles("RIDER"),
    completeDelivery
);

module.exports = router;