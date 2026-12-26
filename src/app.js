const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");

const authRoutes = require("./routes/authRoutes");
const orderRoutes = require("./routes/orderRoutes");
const riderRoutes = require("./routes/riderRoutes");
const locationRoutes = require("./routes/locationRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const restaurantRoutes = require("./routes/restaurantRoutes");
const supportRoutes = require("./routes/supportRoutes");

const app = express();

// =====================================
// MIDDLEWARES
// =====================================

app.use(helmet());
app.use(cors());

// Preserve raw body for payment webhook signature verification
app.use(express.json({
    verify: (req, res, buf) => {
        if (req.path === "/api/payments/webhook") {
            req.rawBody = Buffer.from(buf);
        }
    }
}));

// =====================================
// SWAGGER API DOCUMENTATION
// =====================================

app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// =====================================
// API ROUTES
// =====================================

// Authentication
app.use("/api/auth", authRoutes);

// Orders
app.use("/api/orders", orderRoutes);

// Riders
app.use("/api/riders", riderRoutes);

// Live Location Tracking
app.use("/api/locations", locationRoutes);

// Payments
app.use("/api/payments", paymentRoutes);

// Restaurants
app.use("/api/restaurants", restaurantRoutes);

// Support Tickets
app.use("/api/support", supportRoutes);

// =====================================
// WELCOME API
// =====================================

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Welcome to Tomato Live Backend API",
        project: "Tomato Live",
        version: "1.0.0"
    });
});

// =====================================
// HEALTH CHECK API
// =====================================

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Tomato Live Server is Running",
        status: "Healthy"
    });
});

// =====================================
// 404 HANDLER
// =====================================

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API Route Not Found"
    });
});

module.exports = app;