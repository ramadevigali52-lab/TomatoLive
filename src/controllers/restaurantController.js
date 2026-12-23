const prisma = require("../config/database");


// =====================================
// GET ALL RESTAURANTS
// =====================================

const getAllRestaurants = async (req, res) => {
    try {
        const restaurants = await prisma.restaurant.findMany({
            orderBy: {
                createdAt: "desc"
            }
        });

        return res.status(200).json({
            success: true,
            count: restaurants.length,
            restaurants
        });

    } catch (error) {
        console.error("GET ALL RESTAURANTS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch restaurants"
        });
    }
};


// =====================================
// GET RESTAURANT BY ID
// =====================================

const getRestaurantById = async (req, res) => {
    try {
        const { restaurantId } = req.params;

        const restaurant = await prisma.restaurant.findUnique({
            where: {
                id: restaurantId
            }
        });

        if (!restaurant) {
            return res.status(404).json({
                success: false,
                message: "Restaurant not found"
            });
        }

        return res.status(200).json({
            success: true,
            restaurant
        });

    } catch (error) {
        console.error("GET RESTAURANT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch restaurant"
        });
    }
};


// =====================================
// CREATE RESTAURANT
// =====================================

const createRestaurant = async (req, res) => {
    try {
        const {
            name,
            address,
            latitude,
            longitude,
            userId
        } = req.body;

        if (!name || !address || latitude == null || longitude == null) {
            return res.status(400).json({
                success: false,
                message: "Name, address, latitude and longitude are required"
            });
        }

        const restaurant = await prisma.restaurant.create({
            data: {
                name,
                address,
                latitude: Number(latitude),
                longitude: Number(longitude),
                ...(userId ? { userId } : {})
            }
        });

        return res.status(201).json({
            success: true,
            message: "Restaurant created successfully",
            restaurant
        });

    } catch (error) {
        console.error("CREATE RESTAURANT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create restaurant"
        });
    }
};


// =====================================
// GET RESTAURANT ORDERS
// =====================================

const getRestaurantOrders = async (req, res) => {
    try {
        const userId = req.user.userId;

        const restaurant = await prisma.restaurant.findUnique({
            where: {
                userId: userId
            }
        });

        if (!restaurant) {
            return res.status(404).json({
                success: false,
                message: "Restaurant not found"
            });
        }

        const orders = await prisma.order.findMany({
            where: {
                restaurantId: restaurant.id
            },
            include: {
                customer: {
                    select: {
                        name: true,
                        phone: true
                    }
                },
                payment: true,
                rider: true
            },
            orderBy: {
                createdAt: "desc"
            }
        });

        return res.status(200).json({
            success: true,
            count: orders.length,
            orders
        });

    } catch (error) {
        console.error("GET RESTAURANT ORDERS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch restaurant orders"
        });
    }
};


// =====================================
// CONFIRM RESTAURANT ORDER
// PLACED â†’ CONFIRMED
// =====================================

const confirmRestaurantOrder = async (req, res) => {
    try {
        const { orderId } = req.params;
        const userId = req.user.userId;

        const restaurant = await prisma.restaurant.findUnique({
            where: {
                userId: userId
            }
        });

        if (!restaurant) {
            return res.status(404).json({
                success: false,
                message: "Restaurant not found"
            });
        }

        const order = await prisma.order.findFirst({
            where: {
                id: orderId,
                restaurantId: restaurant.id
            }
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        if (order.status !== "PLACED") {
            return res.status(400).json({
                success: false,
                message: `Cannot confirm order with status ${order.status}`
            });
        }

        const updated = await prisma.order.updateMany({
            where: {
                id: orderId,
                restaurantId: restaurant.id,
                status: "PLACED"
            },
            data: {
                status: "CONFIRMED"
            }
        });

        if (updated.count === 0) {
            return res.status(409).json({
                success: false,
                message: "Order status changed. Please refresh and try again."
            });
        }

        const updatedOrder = await prisma.order.findUnique({
            where: {
                id: orderId
            },
            include: {
                customer: {
                    select: {
                        name: true,
                        phone: true
                    }
                },
                payment: true,
                rider: true
            }
        });

        return res.status(200).json({
            success: true,
            message: "Order confirmed successfully",
            order: updatedOrder
        });

    } catch (error) {
        console.error("CONFIRM ORDER ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to confirm order"
        });
    }
};


// =====================================
// START PREPARING ORDER
// CONFIRMED â†’ PREPARING
// =====================================

const startPreparingOrder = async (req, res) => {
    try {
        const { orderId } = req.params;
        const userId = req.user.userId;

        const restaurant = await prisma.restaurant.findUnique({
            where: {
                userId: userId
            }
        });

        if (!restaurant) {
            return res.status(404).json({
                success: false,
                message: "Restaurant not found"
            });
        }

        const order = await prisma.order.findFirst({
            where: {
                id: orderId,
                restaurantId: restaurant.id
            }
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        if (order.status !== "CONFIRMED") {
            return res.status(400).json({
                success: false,
                message: `Cannot prepare order with status ${order.status}`
            });
        }

        const updated = await prisma.order.updateMany({
            where: {
                id: orderId,
                restaurantId: restaurant.id,
                status: "CONFIRMED"
            },
            data: {
                status: "PREPARING"
            }
        });

        if (updated.count === 0) {
            return res.status(409).json({
                success: false,
                message: "Order status changed. Please refresh and try again."
            });
        }

        const updatedOrder = await prisma.order.findUnique({
            where: {
                id: orderId
            },
            include: {
                customer: {
                    select: {
                        name: true,
                        phone: true
                    }
                },
                payment: true,
                rider: true
            }
        });

        return res.status(200).json({
            success: true,
            message: "Order preparation started successfully",
            order: updatedOrder
        });

    } catch (error) {
        console.error("START PREPARING ORDER ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to start order preparation"
        });
    }
};


// =====================================
// MARK ORDER READY
// PREPARING â†’ READY_FOR_PICKUP
// =====================================

const markOrderReady = async (req, res) => {
    try {
        const { orderId } = req.params;
        const userId = req.user.userId;

        const restaurant = await prisma.restaurant.findUnique({
            where: {
                userId: userId
            }
        });

        if (!restaurant) {
            return res.status(404).json({
                success: false,
                message: "Restaurant not found"
            });
        }

        const order = await prisma.order.findFirst({
            where: {
                id: orderId,
                restaurantId: restaurant.id
            }
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        if (order.status !== "PREPARING") {
            return res.status(400).json({
                success: false,
                message: `Cannot mark order ready with status ${order.status}`
            });
        }

        const updated = await prisma.order.updateMany({
            where: {
                id: orderId,
                restaurantId: restaurant.id,
                status: "PREPARING"
            },
            data: {
                status: "READY_FOR_PICKUP"
            }
        });

        if (updated.count === 0) {
            return res.status(409).json({
                success: false,
                message: "Order status changed. Please refresh and try again."
            });
        }

        const updatedOrder = await prisma.order.findUnique({
            where: {
                id: orderId
            },
            include: {
                customer: {
                    select: {
                        name: true,
                        phone: true
                    }
                },
                payment: true,
                rider: true
            }
        });

        let dispatchQueued = true;

        try {
            const { enqueueDispatch } = require("../services/dispatchService");
            await enqueueDispatch(orderId);
            console.log(`Automatic dispatch queued for order: ${orderId}`);
        } catch (dispatchError) {
            dispatchQueued = false;
            console.error("DISPATCH QUEUE ERROR:", dispatchError.message);
        }

        return res.status(200).json({
            success: true,
            message: "Order marked ready for pickup successfully",
            dispatchQueued,
            order: updatedOrder
        });

    } catch (error) {
        console.error("MARK ORDER READY ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to mark order ready"
        });
    }
};


// =====================================
// EXPORT CONTROLLERS
// =====================================

module.exports = {
    getAllRestaurants,
    getRestaurantById,
    createRestaurant,
    getRestaurantOrders,
    confirmRestaurantOrder,
    startPreparingOrder,
    markOrderReady
};
