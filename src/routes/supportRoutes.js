const express = require("express");
const router = express.Router();

const {
    createSupportTicket,
    getMySupportTickets,
    getAllSupportTickets,
    updateSupportTicketStatus
} = require("../controllers/supportController");

const {
    authenticateUser,
    authorizeRoles
} = require("../middleware/authMiddleware");


// CUSTOMER ROUTES

// Create support ticket
router.post(
    "/",
    authenticateUser,
    authorizeRoles("CUSTOMER"),
    createSupportTicket
);

// Get customer's support tickets
router.get(
    "/my-tickets",
    authenticateUser,
    authorizeRoles("CUSTOMER"),
    getMySupportTickets
);


// ADMIN ROUTES

// Get all support tickets
router.get(
    "/",
    authenticateUser,
    authorizeRoles("ADMIN"),
    getAllSupportTickets
);

// Update support ticket status
router.patch(
    "/:ticketId/status",
    authenticateUser,
    authorizeRoles("ADMIN"),
    updateSupportTicketStatus
);


module.exports = router;