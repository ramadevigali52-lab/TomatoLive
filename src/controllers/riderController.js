const prisma = require("../config/database");

// =====================================
// GET LOGGED-IN RIDER
// =====================================

const getLoggedInRider = async (req, res) => {
    const rider = await prisma.rider.findUnique({
        where: {
            phone: req.user.phone
        }
    });

    return rider;
};


// =====================================
// 1. ADMIN - ASSIGN RIDER TO ORDER
// =====================================

const assignRider = async (req, res) => {
    try {
        const { orderId, riderId } = req.body;

        if (!orderId || !riderId) {
            return res.status(400).json({
                success: false,
                message: "Order ID and Rider ID are required"
            });
        }

        const order = await prisma.order.findUnique({
            where: { id: orderId }
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        if (order.status !== "READY_FOR_PICKUP") {
            return res.status(400).json({
                success: false,
                message: "Rider can only be assigned when order is READY_FOR_PICKUP"
            });
        }

        if (order.riderId) {
            return res.status(400).json({
                success: false,
                message: "A rider is already assigned to this order"
            });
        }

        const rider = await prisma.rider.findUnique({
            where: { id: riderId }
        });

        if (!rider) {
            return res.status(404).json({
                success: false,
                message: "Rider not found"
            });
        }

        if (!rider.isOnline) {
            return res.status(400).json({
                success: false,
                message: "Rider is currently offline"
            });
        }

        const activeOrder = await prisma.order.findFirst({
            where: {
                riderId: riderId,
                status: {
                    in: [
                        "PLACED",
                        "CONFIRMED",
                        "PREPARING",
                        "READY_FOR_PICKUP",
                        "PICKED_UP"
                    ]
                }
            }
        });

        if (activeOrder) {
            return res.status(400).json({
                success: false,
                message: "Rider already has an active order"
            });
        }

        const result = await prisma.order.updateMany({
            where: {
                id: orderId,
                riderId: null,
                status: "READY_FOR_PICKUP"
            },
            data: {
                riderId: riderId
            }
        });

        if (result.count === 0) {
            return res.status(409).json({
                success: false,
                message: "Order assignment failed. Please try again."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Rider assigned successfully",
            data: {
                orderId,
                riderId,
                riderName: rider.name
            }
        });

    } catch (error) {
        console.error("Assign Rider Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};


// =====================================
// 2. RIDER - VIEW ASSIGNED ORDERS
// =====================================

const getRiderOrders = async (req, res) => {
    try {
        const rider = await getLoggedInRider(req);

        if (!rider) {
            return res.status(404).json({
                success: false,
                message: "Rider profile not found"
            });
        }

        const orders = await prisma.order.findMany({
            where: {
                riderId: rider.id
            },
            include: {
                restaurant: true,
                customer: {
                    select: {
                        name: true,
                        phone: true
                    }
                },
                payment: true
            },
            orderBy: {
                createdAt: "desc"
            }
        });

        return res.status(200).json({
            success: true,
            count: orders.length,
            data: orders
        });

    } catch (error) {
        console.error("Get Rider Orders Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};


// =====================================
// 3. RIDER - PICKUP ORDER
// READY_FOR_PICKUP -> PICKED_UP
// =====================================

const pickupOrder = async (req, res) => {
    try {
        const { orderId } = req.params;

        const rider = await getLoggedInRider(req);

        if (!rider) {
            return res.status(404).json({
                success: false,
                message: "Rider profile not found"
            });
        }

        const result = await prisma.order.updateMany({
            where: {
                id: orderId,
                riderId: rider.id,
                status: "READY_FOR_PICKUP"
            },
            data: {
                status: "PICKED_UP"
            }
        });

        if (result.count === 0) {
            return res.status(400).json({
                success: false,
                message: "Order not found, not assigned to you, or not ready for pickup"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Order picked up successfully",
            orderId,
            status: "PICKED_UP"
        });

    } catch (error) {
        console.error("Pickup Order Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};


// =====================================
// 4. RIDER - COMPLETE DELIVERY
// PICKED_UP -> DELIVERED
// =====================================

const completeDelivery = async (req, res) => {
    try {
        const { orderId } = req.params;

        const rider = await getLoggedInRider(req);

        if (!rider) {
            return res.status(404).json({
                success: false,
                message: "Rider profile not found"
            });
        }

        const result = await prisma.order.updateMany({
            where: {
                id: orderId,
                riderId: rider.id,
                status: "PICKED_UP"
            },
            data: {
                status: "DELIVERED"
            }
        });

        if (result.count === 0) {
            return res.status(400).json({
                success: false,
                message: "Order not found, not assigned to you, or not picked up"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Order delivered successfully",
            orderId,
            status: "DELIVERED"
        });

    } catch (error) {
        console.error("Complete Delivery Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};


// =====================================
// EXPORT CONTROLLERS
// =====================================

module.exports = {
    assignRider,
    getRiderOrders,
    pickupOrder,
    completeDelivery
};