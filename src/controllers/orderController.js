const prisma = require("../config/database");

// =====================================
// CREATE ORDER API
// =====================================

const createOrder = async (req, res) => {
    try {
        console.log("========== CREATE ORDER ==========");

        console.log("REQUEST USER:", req.user);
        console.log("REQUEST BODY:", req.body);
        console.log("HEADERS:", req.headers["idempotency-key"]);

        // 1. Authentication Validation
        if (!req.user || !req.user.userId) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized user"
            });
        }

        const customerId = req.user.userId;

        if (req.user.role !== "CUSTOMER") {
            return res.status(403).json({
                success: false,
                message: "Only customers can create orders"
            });
        }

        // 2. Get Request Data
        const {
            restaurantId,
            totalAmount,
            deliveryLat,
            deliveryLng
        } = req.body || {};

        const idempotencyKey = req.headers["idempotency-key"];

        // 3. Validate Idempotency Key
        if (
            !idempotencyKey ||
            typeof idempotencyKey !== "string" ||
            idempotencyKey.trim().length === 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Idempotency-Key header is required"
            });
        }

        // 4. Validate Input
        if (
            !restaurantId ||
            typeof totalAmount !== "number" ||
            !Number.isFinite(totalAmount) ||
            totalAmount <= 0 ||
            typeof deliveryLat !== "number" ||
            !Number.isFinite(deliveryLat) ||
            deliveryLat < -90 ||
            deliveryLat > 90 ||
            typeof deliveryLng !== "number" ||
            !Number.isFinite(deliveryLng) ||
            deliveryLng < -180 ||
            deliveryLng > 180
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid order details"
            });
        }

        // 5. Check Existing Order
        const existingOrder = await prisma.order.findUnique({
            where: {
                idempotencyKey: idempotencyKey
            }
        });

        if (existingOrder) {

            if (existingOrder.customerId !== customerId) {
                return res.status(409).json({
                    success: false,
                    message: "Idempotency key already used"
                });
            }

            return res.status(200).json({
                success: true,
                message: "Order already created",
                order: existingOrder
            });
        }

        // 6. Check Restaurant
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

        // 7. Create Order
        const order = await prisma.order.create({
            data: {
                idempotencyKey,
                customerId,
                restaurantId,
                totalAmount,
                deliveryLat,
                deliveryLng,
                status: "PLACED"
            }
        });

        console.log("ORDER CREATED:", order.id);

        return res.status(201).json({
            success: true,
            message: "Order created successfully",
            order
        });

    } catch (error) {

        console.error("CREATE ORDER ERROR:", error);

        if (error.code === "P2002") {
            try {
                const existingOrder = await prisma.order.findUnique({
                    where: {
                        idempotencyKey: req.headers["idempotency-key"]
                    }
                });

                if (
                    existingOrder &&
                    existingOrder.customerId === req.user.userId
                ) {
                    return res.status(200).json({
                        success: true,
                        message: "Order already created",
                        order: existingOrder
                    });
                }
            } catch (lookupError) {
                console.error("DUPLICATE LOOKUP ERROR:", lookupError);
            }

            return res.status(409).json({
                success: false,
                message: "Duplicate order request"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        });
    }
};


// =====================================
// UPDATE ORDER STATUS API
// =====================================

const updateOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!req.user || !req.user.userId) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized user"
            });
        }

        const allowedStatuses = [
            "CONFIRMED",
            "PREPARING",
            "READY_FOR_PICKUP",
            "PICKED_UP",
            "DELIVERED",
            "CANCELLED"
        ];

        if (!status || !allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order status"
            });
        }

        // 1. Find Order
        const order = await prisma.order.findUnique({
            where: { id },
            include: {
                restaurant: true,
                rider: true
            }
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        // 2. Restaurant Authorization
        if (req.user.role === "RESTAURANT") {

            const restaurantUser = await prisma.restaurant.findFirst({
                where: {
                    userId: req.user.userId
                }
            });

            if (
                !restaurantUser ||
                order.restaurantId !== restaurantUser.id
            ) {
                return res.status(403).json({
                    success: false,
                    message: "You are not authorized to update this order"
                });
            }

            if (![
                "CONFIRMED",
                "PREPARING",
                "READY_FOR_PICKUP"
            ].includes(status)) {
                return res.status(403).json({
                    success: false,
                    message: "Restaurant cannot perform this status update"
                });
            }
        }

        // 3. Rider Authorization
        if (req.user.role === "RIDER") {

            const rider = await prisma.rider.findFirst({
                where: {
                    phone: req.user.phone
                }
            });

            if (!rider || order.riderId !== rider.id) {
                return res.status(403).json({
                    success: false,
                    message: "This order is not assigned to you"
                });
            }

            if (!["PICKED_UP", "DELIVERED"].includes(status)) {
                return res.status(403).json({
                    success: false,
                    message: "Rider cannot perform this status update"
                });
            }
        }

        // 4. Customer Authorization
        if (req.user.role === "CUSTOMER") {
            return res.status(403).json({
                success: false,
                message: "Customers cannot update order status"
            });
        }

        // 5. Valid Status Transitions
        const validTransitions = {
            PLACED: ["CONFIRMED", "CANCELLED"],
            CONFIRMED: ["PREPARING", "CANCELLED"],
            PREPARING: ["READY_FOR_PICKUP"],
            READY_FOR_PICKUP: ["PICKED_UP"],
            PICKED_UP: ["DELIVERED"],
            DELIVERED: [],
            CANCELLED: []
        };

        if (
            !validTransitions[order.status] ||
            !validTransitions[order.status].includes(status)
        ) {
            return res.status(400).json({
                success: false,
                message: `Cannot change status from ${order.status} to ${status}`
            });
        }

        // 6. Update Order
        const updatedOrder = await prisma.order.update({
            where: { id },
            data: { status }
        });

        return res.status(200).json({
            success: true,
            message: "Order status updated successfully",
            order: updatedOrder
        });

    } catch (error) {
        console.error("UPDATE ORDER STATUS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};


// =====================================
// GET ALL ORDERS API (ADMIN)
// =====================================

const getAllOrders = async (req, res) => {
    try {

        if (!req.user || req.user.role !== "ADMIN") {
            return res.status(403).json({
                success: false,
                message: "Admin access required"
            });
        }

        const orders = await prisma.order.findMany({
            orderBy: {
                createdAt: "desc"
            },
            include: {
                restaurant: true
            }
        });

        return res.status(200).json({
            success: true,
            count: orders.length,
            orders
        });

    } catch (error) {
        console.error("GET ALL ORDERS ERROR:", error);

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
    createOrder,
    updateOrderStatus,
    getAllOrders
};
