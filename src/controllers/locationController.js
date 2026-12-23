const prisma = require("../config/database");

// =====================================
// UPDATE RIDER LIVE LOCATION
// =====================================

const updateRiderLocation = async (req, res) => {
    try {
        const { latitude, longitude } = req.body;

        // Validate coordinates
        if (
            typeof latitude !== "number" ||
            typeof longitude !== "number" ||
            latitude < -90 || latitude > 90 ||
            longitude < -180 || longitude > 180
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid latitude and longitude are required"
            });
        }

        // Get logged-in rider
        const user = await prisma.user.findUnique({
            where: { id: req.user.userId }
        });

        if (!user || user.role !== "RIDER") {
            return res.status(403).json({
                success: false,
                message: "Only riders can update their location"
            });
        }

        // Find rider profile
        const rider = await prisma.rider.findUnique({
            where: { phone: user.phone }
        });

        if (!rider) {
            return res.status(404).json({
                success: false,
                message: "Rider profile not found"
            });
        }

        // Update rider location
        const updatedRider = await prisma.rider.update({
            where: { id: rider.id },
            data: {
                latitude,
                longitude
            }
        });

        return res.status(200).json({
            success: true,
            message: "Rider location updated successfully",
            location: {
                latitude: updatedRider.latitude,
                longitude: updatedRider.longitude
            }
        });

    } catch (error) {
        console.error("LOCATION UPDATE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update rider location"
        });
    }
};


// =====================================
// GET CUSTOMER ORDER LIVE LOCATION
// =====================================

const getOrderTracking = async (req, res) => {
    try {
        const { orderId } = req.params;

        // Find order belonging to logged-in customer
        const order = await prisma.order.findFirst({
            where: {
                id: orderId,
                customerId: req.user.userId
            },
            include: {
                rider: {
                    select: {
                        id: true,
                        name: true,
                        latitude: true,
                        longitude: true,
                        isOnline: true
                    }
                }
            }
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        if (!order.rider) {
            return res.status(404).json({
                success: false,
                message: "No rider assigned to this order yet"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Order tracking details fetched successfully",
            tracking: {
                orderId: order.id,
                orderStatus: order.status,
                rider: order.rider
            }
        });

    } catch (error) {
        console.error("ORDER TRACKING ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch order tracking details"
        });
    }
};


// =====================================
// EXPORT CONTROLLERS
// =====================================

module.exports = {
    updateRiderLocation,
    getOrderTracking
};
