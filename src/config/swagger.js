const swaggerJsdoc = require("swagger-jsdoc");
const path = require("path");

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
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT"
                }
            }
        }
    },
   apis: [path.resolve(__dirname, "../routes/*.js").replace(/\\/g, "/")]
};

module.exports = swaggerJsdoc(options);