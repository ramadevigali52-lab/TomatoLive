const swaggerJsdoc = require("swagger-jsdoc");

const options = {
    definition: {
        openapi: "3.0.0",
        info: {
            title: "Tomato Live API",
            version: "1.0.0",
            description: "Backend API documentation for Tomato Live food delivery platform"
        },
        servers: [
            {
                url: "https://tomatolive-api.onrender.com",
                description: "Production server"
            },
            {
                url: "http://localhost:5000",
                description: "Local development server"
            }
        ]
    },
    apis: ["./src/routes/*.js"]
};

module.exports = swaggerJsdoc(options);
