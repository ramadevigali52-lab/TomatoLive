const prisma = require("../config/database");

// =====================================
// CREATE SUPPORT TICKET
// =====================================
const createSupportTicket = async (req, res) => {
    try {
        const { orderId, subject, description } = req.body;

        if (!orderId || !subject || !description) {
            return res.status(400).json({
                success: false,
                message: "Order ID, subject and description are required"
            });
        }

        const order = await prisma.order.findFirst({
            where: {
                id: orderId,
                customerId: req.user.userId
            }
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        const ticket = await prisma.supportTicket.create({
            data: {
                orderId,
                customerId: req.user.userId,
                subject,
                description,
                status: "OPEN"
            }
        });

        return res.status(201).json({
            success: true,
            message: "Support ticket created successfully",
            ticket
        });

    } catch (error) {
        console.error("CREATE SUPPORT TICKET ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create support ticket"
        });
    }
};


// =====================================
// GET CUSTOMER SUPPORT TICKETS
// =====================================
const getMySupportTickets = async (req, res) => {
    try {
        const tickets = await prisma.supportTicket.findMany({
            where: {
                customerId: req.user.userId
            },
            orderBy: {
                createdAt: "desc"
            }
        });

        return res.status(200).json({
            success: true,
            count: tickets.length,
            tickets
        });

    } catch (error) {
        console.error("GET SUPPORT TICKETS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch support tickets"
        });
    }
};


// =====================================
// ADMIN GET ALL SUPPORT TICKETS
// =====================================
const getAllSupportTickets = async (req, res) => {
    try {
        const tickets = await prisma.supportTicket.findMany({
            orderBy: {
                createdAt: "desc"
            }
        });

        return res.status(200).json({
            success: true,
            count: tickets.length,
            tickets
        });

    } catch (error) {
        console.error("GET ALL SUPPORT TICKETS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch support tickets"
        });
    }
};


// =====================================
// ADMIN UPDATE SUPPORT TICKET STATUS
// =====================================
const updateSupportTicketStatus = async (req, res) => {
    try {
        const { ticketId } = req.params;
        const { status } = req.body;

        const allowedStatuses = [
            "OPEN",
            "IN_PROGRESS",
            "RESOLVED",
            "CLOSED"
        ];

        if (!status || !allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid status. Allowed statuses: OPEN, IN_PROGRESS, RESOLVED, CLOSED"
            });
        }

        const existingTicket = await prisma.supportTicket.findUnique({
            where: {
                id: ticketId
            }
        });

        if (!existingTicket) {
            return res.status(404).json({
                success: false,
                message: "Support ticket not found"
            });
        }

        const updatedTicket = await prisma.supportTicket.update({
            where: {
                id: ticketId
            },
            data: {
                status
            }
        });

        return res.status(200).json({
            success: true,
            message: "Support ticket status updated successfully",
            ticket: updatedTicket
        });

    } catch (error) {
        console.error("UPDATE SUPPORT TICKET ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update support ticket status"
        });
    }
};


// =====================================
// EXPORT CONTROLLERS
// =====================================
module.exports = {
    createSupportTicket,
    getMySupportTickets,
    getAllSupportTickets,
    updateSupportTicketStatus
};