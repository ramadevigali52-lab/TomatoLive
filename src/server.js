require("dotenv").config();

const http = require("http");
const app = require("./app");
const prisma = require("./config/database");
const initializeSocket = require("./socket");

const { dispatchQueue } = require("./services/dispatchService");
const redisConnection = require("./config/redis");

const PORT = process.env.PORT || 5000;

const httpServer = http.createServer(app);
const io = initializeSocket(httpServer);

let dispatchWorker;

async function startServer() {
    try {
        // Connect PostgreSQL
        await prisma.$connect();
        console.log("PostgreSQL Database Connected!");

        // Start automatic dispatch worker
        dispatchWorker = require("./workers/dispatchWorker");
        await dispatchWorker.waitUntilReady();
        console.log("Dispatch Worker Started!");

        // Start HTTP server
        httpServer.listen(PORT, () => {
            console.log("--------------------------------");
            console.log("TOMATO LIVE BACKEND");
            console.log("--------------------------------");
            console.log(`Server running on port ${PORT}`);
            console.log(`URL: http://localhost:${PORT}`);
            console.log("Socket.IO: Enabled");
            console.log("Redis: Connected");
            console.log("Automatic Dispatch: Enabled");
            console.log("--------------------------------");
        });

    } catch (error) {
        console.error("Server Startup Error:", error);
        process.exit(1);
    }
}

// Graceful shutdown
let isShuttingDown = false;

async function shutdown() {
    if (isShuttingDown) return;
    isShuttingDown = true;

    console.log("Shutting down Tomato Live server...");

    try {
        if (dispatchWorker) {
            await dispatchWorker.close();
        }

        await io.close();

        await dispatchQueue.close();
        await redisConnection.quit();

        await prisma.$disconnect();

        console.log("All connections closed successfully.");
        process.exit(0);

    } catch (error) {
        console.error("Shutdown Error:", error);
        process.exit(1);
    }
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

startServer();
