const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const prisma = require("./config/database");

function initializeSocket(httpServer) {
    const io = new Server(httpServer, {
        cors: {
            origin: "*",
            methods: ["GET", "POST"]
        }
    });

    // Authenticate socket using JWT
    io.use((socket, next) => {
        try {
            const token = socket.handshake.auth?.token;

            if (!token) {
                return next(new Error("Authentication token required"));
            }

            socket.user = jwt.verify(token, process.env.JWT_SECRET);
            next();

        } catch (error) {
            next(new Error("Invalid or expired token"));
        }
    });

    io.on("connection", (socket) => {
        console.log("Socket connected:", socket.id, socket.user.role);

        // CUSTOMER JOINS TRACKING ROOM
        socket.on("join-order-tracking", async (data, callback) => {
            try {
                if (socket.user.role !== "CUSTOMER") {
                    throw new Error("Only customers can join tracking rooms");
                }

                const { orderId } = data || {};

                if (!orderId) {
                    throw new Error("Order ID is required");
                }

                const order = await prisma.order.findFirst({
                    where: {
                        id: orderId,
                        customerId: socket.user.userId
                    }
                });

                if (!order) {
                    throw new Error("Order not found or access denied");
                }

                if (!order.riderId) {
                    throw new Error("No rider assigned to this order");
                }

                socket.join(`order:${orderId}`);

                if (typeof callback === "function") {
                    callback({
                        success: true,
                        message: "Joined tracking room successfully"
                    });
                }

            } catch (error) {
                if (typeof callback === "function") {
                    callback({
                        success: false,
                        message: error.message
                    });
                }
            }
        });

        // RIDER UPDATES LIVE LOCATION
        socket.on("rider-location-update", async (data, callback) => {
            try {
                if (socket.user.role !== "RIDER") {
                    throw new Error("Only riders can update location");
                }

                const { orderId, latitude, longitude } = data || {};

                if (
                    !orderId ||
                    typeof latitude !== "number" ||
                    typeof longitude !== "number" ||
                    latitude < -90 ||
                    latitude > 90 ||
                    longitude < -180 ||
                    longitude > 180
                ) {
                    throw new Error("Valid order ID and coordinates are required");
                }

                const user = await prisma.user.findUnique({
                    where: { id: socket.user.userId }
                });

                if (!user || !user.phone) {
                    throw new Error("Rider user profile not found");
                }

                const rider = await prisma.rider.findUnique({
                    where: { phone: user.phone }
                });

                if (!rider) {
                    throw new Error("Rider profile not found");
                }

                const order = await prisma.order.findFirst({
                    where: {
                        id: orderId,
                        riderId: rider.id,
                        status: "PICKED_UP"
                    }
                });

                if (!order) {
                    throw new Error("Order is not assigned to you or not picked up");
                }

                const updatedRider = await prisma.rider.update({
                    where: { id: rider.id },
                    data: { latitude, longitude }
                });

                const locationData = {
                    orderId,
                    orderStatus: order.status,
                    rider: {
                        id: updatedRider.id,
                        name: updatedRider.name,
                        latitude: updatedRider.latitude,
                        longitude: updatedRider.longitude
                    }
                };

                io.to(`order:${orderId}`).emit(
                    "rider-location-updated",
                    locationData
                );

                if (typeof callback === "function") {
                    callback({
                        success: true,
                        message: "Location broadcast successfully",
                        location: locationData
                    });
                }

            } catch (error) {
                if (typeof callback === "function") {
                    callback({
                        success: false,
                        message: error.message
                    });
                }
            }
        });

        socket.on("disconnect", () => {
            console.log("Socket disconnected:", socket.id);
        });
    });

    return io;
}

module.exports = initializeSocket;
