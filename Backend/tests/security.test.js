process.env.TEST_RATE_LIMIT = "1";
process.env.AUTH_RATE_LIMIT_MAX = "4";

const { default: request } = await import("supertest");
const { default: app } = await import("../src/app.js");

const { connectDB, disconnectDB } = await import("../src/config/db.js");
beforeAll(connectDB);
afterAll(disconnectDB);

describe("Security hardening", () => {
  test("helmet security headers are set and x-powered-by is hidden", async () => {
    const res = await request(app).get("/");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["strict-transport-security"]).toBeDefined();
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  test("CORS only allows the configured client origin, with credentials", async () => {
    const good = await request(app).get("/").set("Origin", "http://localhost:5173");
    expect(good.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
    expect(good.headers["access-control-allow-credentials"]).toBe("true");
    const bad = await request(app).get("/").set("Origin", "https://evil.example");
    expect(bad.headers["access-control-allow-origin"]).toBeUndefined();
  });

  test("auth endpoints are rate limited (429 after the limit)", async () => {
    const statuses = [];
    for (let i = 0; i < 6; i++) statuses.push((await request(app).post("/api/auth/login").send({ email: "x@y.com", password: "whatever1" })).status);
    expect(statuses.slice(0, 4)).toEqual([401, 401, 401, 401]);
    expect(statuses).toContain(429);
  });

  test("oversized JSON body is rejected", async () => {
    const res = await request(app).post("/api/auth/forgot-password").send({ email: "a@b.com", pad: "x".repeat(200 * 1024) });
    expect(res.status).toBe(413);
  });
});
