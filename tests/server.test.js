require("dotenv").config();

const request = require("supertest");
const app = require("../src/app");

describe("Tomato Live Backend API Tests", () => {

    test("GET / - Should return welcome message", async () => {
        const response = await request(app).get("/");

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.project).toBe("Tomato Live");
    });

    test("GET /api/health - Should return healthy status", async () => {
        const response = await request(app).get("/api/health");

        expect(response.status).toBe(200);
        expect(response.body.status).toBe("Healthy");
    });

    test("GET /api/auth/test - Should verify auth routes", async () => {
        const response = await request(app).get("/api/auth/test");

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
    });

    test("GET /api/riders/orders - Should reject missing token", async () => {
        const response = await request(app).get("/api/riders/orders");

        expect(response.status).toBe(401);
        expect(response.body.success).toBe(false);
    });

    test("GET /invalid-route - Should return 404", async () => {
        const response = await request(app).get("/invalid-route");

        expect(response.status).toBe(404);
        expect(response.body.success).toBe(false);
    });

});
