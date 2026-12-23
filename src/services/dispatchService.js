const { Queue } = require("bullmq");
const redisConnection = require("../config/redis");

const dispatchQueue = new Queue("order-dispatch", {
    connection: redisConnection
});

const enqueueDispatch = async (orderId) => {
    if (!orderId) {
        throw new Error("Order ID is required for dispatch");
    }

    const job = await dispatchQueue.add(
        "dispatch-order",
        { orderId },
        {
            jobId: `dispatch-${orderId}`,
            attempts: 3,
            backoff: {
                type: "exponential",
                delay: 2000
            },
            removeOnComplete: true,
            removeOnFail: false
        }
    );

    console.log(`Dispatch job queued for order: ${orderId}`);

    return job;
};

module.exports = {
    dispatchQueue,
    enqueueDispatch
};
