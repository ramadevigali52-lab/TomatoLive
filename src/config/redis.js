const IORedis = require("ioredis");

if (!process.env.REDIS_URL) {
    throw new Error("REDIS_URL is not configured in .env");
}

const redisConnection = new IORedis(process.env.REDIS_URL, {
    maxRetriesPerRequest: null,
    enableReadyCheck: true
});

redisConnection.on("connect", () => {
    console.log("Redis Connected!");
});

redisConnection.on("error", (error) => {
    console.error("Redis Connection Error:", error.message);
});

module.exports = redisConnection;
