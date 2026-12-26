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

/**
 * @swagger
 * tags:
 *   name: Support
 *   description: Customer support ticket management APIs
 */

/**
 * @swagger
 * /api/support:
 *   post:
 *     summary: Create support ticket (Customer)
 *     tags: [Support]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Support ticket created successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Customer access required
 *
 *   get:
 *     summary: Get all support tickets (Admin)
 *     tags: [Support]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Support tickets retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin access required
 */
router.post(
    "/",
    authenticateUser,
    authorizeRoles("CUSTOMER"),
    createSupportTicket
);

router.get(
    "/",
    authenticateUser,
    authorizeRoles("ADMIN"),
    getAllSupportTickets
);

/**
 * @swagger
 * /api/support/my-tickets:
 *   get:
 *     summary: Get customer's support tickets
 *     tags: [Support]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Customer tickets retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get(
    "/my-tickets",
    authenticateUser,
    authorizeRoles("CUSTOMER"),
    getMySupportTickets
);

/**
 * @swagger
 * /api/support/{ticketId}/status:
 *   patch:
 *     summary: Update support ticket status (Admin)
 *     tags: [Support]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: ticketId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Ticket status updated successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin access required
 */
router.patch(
    "/:ticketId/status",
    authenticateUser,
    authorizeRoles("ADMIN"),
    updateSupportTicketStatus
);

module.exports = router;