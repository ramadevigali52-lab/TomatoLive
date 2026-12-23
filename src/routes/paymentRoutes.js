const express = require("express");
const router = express.Router();

const paymentController = require("../controllers/paymentController");

const authMiddleware = require("../middleware/authMiddleware");

// Check imported functions
if (typeof authMiddleware.authenticateUser !== "function") {
    throw new Error("authenticateUser middleware is missing or not exported");
}

if (typeof authMiddleware.authorizeRoles !== "function") {
    throw new Error("authorizeRoles middleware is missing or not exported");
}

if (typeof paymentController.createPayment !== "function") {
    throw new Error("createPayment controller is missing or not exported");
}

if (typeof paymentController.updatePaymentStatus !== "function") {
    throw new Error("updatePaymentStatus controller is missing or not exported");
}

if (typeof paymentController.getPaymentDetails !== "function") {
    throw new Error("getPaymentDetails controller is missing or not exported");
}

// CUSTOMER: CREATE PAYMENT
router.post(
    "/create",
    authMiddleware.authenticateUser,
    authMiddleware.authorizeRoles("CUSTOMER"),
    paymentController.createPayment
);

// ADMIN: UPDATE PAYMENT STATUS
router.patch(
    "/:paymentId/status",
    authMiddleware.authenticateUser,
    authMiddleware.authorizeRoles("ADMIN"),
    paymentController.updatePaymentStatus
);

// CUSTOMER: GET PAYMENT DETAILS
router.get(
    "/:orderId",
    authMiddleware.authenticateUser,
    authMiddleware.authorizeRoles("CUSTOMER"),
    paymentController.getPaymentDetails
);

module.exports = router;
