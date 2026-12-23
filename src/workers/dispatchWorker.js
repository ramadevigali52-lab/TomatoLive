const { Worker } = require("bullmq");
const prisma = require("../config/database");
const redisConnection = require("../config/redis");

// Calculate distance between two GPS coordinates (in kilometres)
const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const toRadians = (degree) => degree * (Math.PI / 180);

    const earthRadius = 6371;

    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);

    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRadians(lat1)) *
        Math.cos(toRadians(lat2)) *
        Math.sin(dLon / 2) ** 2;

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return earthRadius * c;
};

// Find and assign the nearest available rider
const processDispatch = async (job) => {
    const { orderId } = job.data;

    console.log(`Processing dispatch for order: ${orderId}`);

    // Get order and restaurant location
    const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: {
            restaurant: true
        }
    });

    if (!order) {
        throw new Error("Order not found");
    }

    if (order.status !== "READY_FOR_PICKUP") {
        console.log("Order is not ready for pickup. Skipping dispatch.");
        return { assigned: false, reason: "ORDER_NOT_READY" };
    }

    if (order.riderId) {
        console.log("Order already has an assigned rider.");
        return { assigned: false, reason: "RIDER_ALREADY_ASSIGNED" };
    }

    // Find online riders with valid GPS coordinates
    const riders = await prisma.rider.findMany({
        where: {
            isOnline: true,
            latitude: { not: null },
            longitude: { not: null }
        }
    });

    const availableRiders = [];

    // Exclude riders who already have active orders
    for (const rider of riders) {
        const activeOrder = await prisma.order.findFirst({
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

        if (activeOrder) {
            continue;
        }

        const distance = calculateDistance(
            order.restaurant.latitude,
            order.restaurant.longitude,
            rider.latitude,
            rider.longitude
        );

        availableRiders.push({
            rider,
            distance
        });
    }

    if (availableRiders.length === 0) {
        throw new Error("No available riders found. Dispatch will be retried.");
    }

    // Sort riders by distance (nearest first)
    availableRiders.sort((a, b) => a.distance - b.distance);

    // Try assigning the nearest available rider
    for (const candidate of availableRiders) {
        const result = await prisma.order.updateMany({
            where: {
                id: orderId,
                status: "READY_FOR_PICKUP",
                riderId: null
            },
            data: {
                riderId: candidate.rider.id
            }
        });

        if (result.count === 1) {
            console.log(
                `Rider ${candidate.rider.name} assigned to order ${orderId}.`
            );

            return {
                assigned: true,
                orderId,
                riderId: candidate.rider.id,
                riderName: candidate.rider.name,
                distanceKm: Number(candidate.distance.toFixed(2))
            };
        }

        // Another process may have assigned this order already
        const latestOrder = await prisma.order.findUnique({
            where: { id: orderId }
        });

        if (!latestOrder || latestOrder.status !== "READY_FOR_PICKUP") {
            return { assigned: false, reason: "ORDER_STATUS_CHANGED" };
        }

        if (latestOrder.riderId) {
            return { assigned: false, reason: "RIDER_ALREADY_ASSIGNED" };
        }
    }

    throw new Error("Could not assign an available rider. Retrying dispatch.");
};

// Separate Redis connection for the worker
const workerRedisConnection = redisConnection.duplicate();

// Start BullMQ worker
const dispatchWorker = new Worker(
    "order-dispatch",
    processDispatch,
    {
        connection: workerRedisConnection,
        concurrency: 1
    }
);

dispatchWorker.on("completed", (job, result) => {
    console.log(`Dispatch job completed: ${job.id}`, result);
});

dispatchWorker.on("failed", (job, error) => {
    console.error(`Dispatch job failed: ${job?.id}`, error.message);
});

dispatchWorker.on("error", (error) => {
    console.error("Dispatch Worker Error:", error.message);
});

module.exports = dispatchWorker;
