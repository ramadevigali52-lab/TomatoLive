const request = require("supertest");
const app = require("../src/app");

describe("Authentication Validation Tests", () => {

    test("Registration should reject missing fields", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({});

        expect(response.status).toBe(400);
        expect(response.body.success).toBe(false);
    });

    test("Registration should reject invalid email", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User",
                email: "invalid-email",
                password: "Password123"
            });

        expect(response.status).toBe(400);
    });

    test("Registration should reject short password", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User",
                email: "test@example.com",
                password: "123"
            });

        expect(response.status).toBe(400);
    });

});
