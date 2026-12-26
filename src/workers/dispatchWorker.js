const { Worker } = require("bullmq");
const prisma = require("../config/database");
const redisConnection = require("../config/redis");
const {
    enqueueDispatch,
    dispatchQueue
} = require("../services/dispatchService");

const OFFER_TIMEOUT = 30000;
const MAX_DISTANCE_KM = 5;

const ACTIVE_STATUSES = [
    "PLACED",
    "CONFIRMED",
    "PREPARING",
    "READY_FOR_PICKUP",
    "PICKED_UP"
];

// Calculate distance between two GPS coordinates (km)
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

    return earthRadius * 2 * Math.atan2(
        Math.sqrt(a),
        Math.sqrt(1 - a)
    );
};

// Find nearest eligible rider and create an offer
const processDispatch = async (job) => {
    const { orderId } = job.data;

    console.log(`Processing dispatch for order: ${orderId}`);

    const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { restaurant: true }
    });

    if (
        !order ||
        order.status !== "READY_FOR_PICKUP" ||
        order.riderId
    ) {
        return {
            assigned: false,
            reason: "ORDER_NOT_AVAILABLE"
        };
    }

    // Check whether an active offer already exists
    const pendingOffer = await prisma.riderOffer.findFirst({
        where: {
            orderId,
            status: "PENDING",
            expiresAt: { gt: new Date() }
        }
    });

    if (pendingOffer) {
        return {
            assigned: false,
            reason: "OFFER_ALREADY_PENDING"
        };
    }

    // Get online riders with valid GPS coordinates
    const riders = await prisma.rider.findMany({
        where: {
            isOnline: true,
            latitude: { not: null },
            longitude: { not: null }
        }
    });

    const candidates = [];

    for (const rider of riders) {
        // Check rider's active order count
        const activeOrders = await prisma.order.count({
            where: {
                riderId: rider.id,
                status: {
                    in: ACTIVE_STATUSES
                }
            }
        });

        if (activeOrders >= rider.capacity) {
            continue;
        }

        // Avoid offering the same order to the same rider again
        const previousOffer = await prisma.riderOffer.findFirst({
            where: {
                orderId,
                riderId: rider.id
            }
        });

        if (previousOffer) {
            continue;
        }

        const distance = calculateDistance(
            order.restaurant.latitude,
            order.restaurant.longitude,
            rider.latitude,
            rider.longitude
        );

        if (distance <= MAX_DISTANCE_KM) {
            candidates.push({
                rider,
                distance
            });
        }
    }

    // Nearest rider first
    candidates.sort((a, b) => a.distance - b.distance);

    if (candidates.length === 0) {
        console.log(`No eligible riders found for order ${orderId}`);

        return {
            assigned: false,
            reason: "NO_AVAILABLE_RIDERS"
        };
    }

    // Create offer for nearest rider
    const candidate = candidates[0];
    const expiresAt = new Date(Date.now() + OFFER_TIMEOUT);

    const offer = await prisma.riderOffer.create({
        data: {
            orderId,
            riderId: candidate.rider.id,
            status: "PENDING",
            expiresAt
        }
    });

    // Schedule durable 30-second expiry job
    await dispatchQueue.add(
        "expire-rider-offer",
        {
            offerId: offer.id,
            orderId
        },
        {
            delay: OFFER_TIMEOUT,
            jobId: `expire-offer-${offer.id}`,
            removeOnComplete: true,
            removeOnFail: false
        }
    );

    console.log(
        `Offer ${offer.id} sent to ${candidate.rider.name}.`
    );

    return {
        assigned: false,
        offered: true,
        orderId,
        offerId: offer.id,
        riderId: candidate.rider.id,
        riderName: candidate.rider.name,
        distanceKm: Number(candidate.distance.toFixed(2))
    };
};

// Expire offer and dispatch to next rider
const processOfferExpiry = async (job) => {
    const { offerId, orderId } = job.data;

    const offer = await prisma.riderOffer.findUnique({
        where: { id: offerId }
    });

    if (!offer || offer.status !== "PENDING") {
        return {
            expired: false,
            reason: "OFFER_ALREADY_HANDLED"
        };
    }

    const expiryResult = await prisma.riderOffer.updateMany({
        where: {
            id: offerId,
            status: "PENDING",
            expiresAt: { lte: new Date() }
        },
        data: {
            status: "EXPIRED"
        }
    });

    if (expiryResult.count === 1) {
        console.log(
            `Offer ${offerId} expired. Trying next rider.`
        );

        const latestOrder = await prisma.order.findUnique({
            where: { id: orderId }
        });

        if (
            latestOrder &&
            latestOrder.status === "READY_FOR_PICKUP" &&
            !latestOrder.riderId
        ) {
            await enqueueDispatch(orderId);
        }

        return {
            expired: true,
            orderId
        };
    }

    return {
        expired: false,
        reason: "OFFER_NOT_EXPIRED"
    };
};

// Separate Redis connection for worker
const workerRedisConnection = redisConnection.duplicate();

// BullMQ worker
const dispatchWorker = new Worker(
    "order-dispatch",
    async (job) => {
        if (job.name === "expire-rider-offer") {
            return processOfferExpiry(job);
        }

        return processDispatch(job);
    },
    {
        connection: workerRedisConnection,
        concurrency: 1
    }
);

dispatchWorker.on("completed", (job, result) => {
    console.log(`Job completed: ${job.id}`, result);
});

dispatchWorker.on("failed", (job, error) => {
    console.error(
        `Job failed: ${job?.id}`,
        error.message
    );
});

dispatchWorker.on("error", (error) => {
    console.error(
        "Dispatch Worker Error:",
        error.message
    );
});

module.exports = dispatchWorker;