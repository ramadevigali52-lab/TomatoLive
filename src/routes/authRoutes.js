const express = require("express");

const router = express.Router();

const {
    registerUser,
    loginUser
} = require("../controllers/authController");

const {
    authenticateUser,
    authorizeRoles
} = require("../middleware/authMiddleware");

// Registration API
router.post("/register", registerUser);

// Login API
router.post("/login", loginUser);

// Protected Profile API
router.get("/profile", authenticateUser, (req, res) => {
    res.status(200).json({
        success: true,
        message: "JWT Authentication Successful!",
        user: req.user
    });
});

// Test API
router.get("/test", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Authentication Routes Working Successfully!"
    });
});

// Admin Only API
router.get(
    "/admin",
    authenticateUser,
    authorizeRoles("ADMIN"),
    (req, res) => {
        res.status(200).json({
            success: true,
            message: "Welcome Admin!",
            user: req.user
        });
    }
);

module.exports = router;