const prisma = require("../config/database");

// =====================================
// GET LOGGED-IN RIDER
// =====================================

const getLoggedInRider = async (req) => {
    return prisma.rider.findUnique({
        where: {
            phone: req.user.phone
        }
    });
};

// =====================================
// 1. ADMIN - ASSIGN RIDER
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

        const rider = await prisma.rider.findUnique({
            where: { id: riderId }
        });

        if (!rider || !rider.isOnline) {
            return res.status(400).json({
                success: false,
                message: "Rider not found or offline"
            });
        }

        const activeOrders = await prisma.order.count({
            where: {
                riderId,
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

        if (activeOrders >= rider.capacity) {
            return res.status(400).json({
                success: false,
                message: "Rider capacity is full"
            });
        }

        const result = await prisma.order.updateMany({
            where: {
                id: orderId,
                riderId: null,
                status: "READY_FOR_PICKUP"
            },
            data: {
                riderId
            }
        });

        if (result.count === 0) {
            return res.status(409).json({
                success: false,
                message: "Order unavailable or already assigned"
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
// =====================================

const pickupOrder = async (req, res) => {
    try {
        const rider = await getLoggedInRider(req);

        if (!rider) {
            return res.status(404).json({
                success: false,
                message: "Rider profile not found"
            });
        }

        const { orderId } = req.params;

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
                message: "Order not assigned to you or not ready"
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
// =====================================

const completeDelivery = async (req, res) => {
    try {
        const rider = await getLoggedInRider(req);

        if (!rider) {
            return res.status(404).json({
                success: false,
                message: "Rider profile not found"
            });
        }

        const { orderId } = req.params;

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
                message: "Order not assigned to you or not picked up"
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
// 5. RIDER - VIEW AVAILABLE OFFERS
// =====================================

const getRiderOffers = async (req, res) => {
    try {
        const rider = await getLoggedInRider(req);

        if (!rider || rider.id !== req.params.id) {
            return res.status(404).json({
                success: false,
                message: "Rider profile not found"
            });
        }

        await prisma.riderOffer.updateMany({
            where: {
                riderId: rider.id,
                status: "PENDING",
                expiresAt: {
                    lte: new Date()
                }
            },
            data: {
                status: "EXPIRED"
            }
        });

        const offers = await prisma.riderOffer.findMany({
            where: {
                riderId: rider.id,
                status: "PENDING",
                expiresAt: {
                    gt: new Date()
                }
            },
            select: {
                id: true,
                orderId: true
            },
            orderBy: {
                createdAt: "desc"
            }
        });

        return res.status(200).json({
            offers: offers.map(offer => ({
                offer_id: offer.id,
                order_id: offer.orderId
            }))
        });

    } catch (error) {
        console.error("Get Rider Offers Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

// =====================================
// 6. RIDER - ACCEPT OFFER
// =====================================

const acceptRiderOffer = async (req, res) => {
    try {
        const rider = await getLoggedInRider(req);

        if (!rider || rider.id !== req.params.id) {
            return res.status(404).json({
                success: false,
                message: "Rider profile not found"
            });
        }

        const { offerId } = req.params;

        const result = await prisma.$transaction(async (tx) => {
            const offer = await tx.riderOffer.findFirst({
                where: {
                    id: offerId,
                    riderId: rider.id,
                    status: "PENDING",
                    expiresAt: {
                        gt: new Date()
                    }
                }
            });

            if (!offer) {
                throw new Error("OFFER_UNAVAILABLE");
            }

            const activeOrders = await tx.order.count({
                where: {
                    riderId: rider.id,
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

            if (activeOrders >= rider.capacity) {
                throw new Error("RIDER_CAPACITY_FULL");
            }

            const assigned = await tx.order.updateMany({
                where: {
                    id: offer.orderId,
                    riderId: null,
                    status: "READY_FOR_PICKUP"
                },
                data: {
                    riderId: rider.id
                }
            });

            if (assigned.count === 0) {
                throw new Error("ORDER_ALREADY_ASSIGNED");
            }

            await tx.riderOffer.update({
                where: {
                    id: offerId
                },
                data: {
                    status: "ACCEPTED",
                    respondedAt: new Date()
                }
            });

            await tx.riderOffer.updateMany({
                where: {
                    orderId: offer.orderId,
                    id: {
                        not: offerId
                    },
                    status: "PENDING"
                },
                data: {
                    status: "EXPIRED"
                }
            });

            return offer;

        }, {
            isolationLevel: "Serializable"
        });

        return res.status(200).json({
            success: true,
            message: "Offer accepted successfully",
            orderId: result.orderId,
            riderId: rider.id
        });

    } catch (error) {
        if (
            error.message === "OFFER_UNAVAILABLE" ||
            error.message === "RIDER_CAPACITY_FULL" ||
            error.message === "ORDER_ALREADY_ASSIGNED"
        ) {
            return res.status(409).json({
                success: false,
                message: error.message
            });
        }

        console.error("Accept Rider Offer Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

// =====================================
// EXPORT ALL CONTROLLERS
// =====================================

module.exports = {
    assignRider,
    getRiderOrders,
    pickupOrder,
    completeDelivery,
    getRiderOffers,
    acceptRiderOffer
};