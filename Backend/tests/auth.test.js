import { app, request, setupDb, teardownDb, makeUser } from "./helpers.js";
import User from "../src/models/User.js";
import { outbox } from "../src/services/email.service.js";

beforeAll(setupDb);
afterAll(teardownDb);

describe("Auth", () => {
  test("register creates user, hashes password, sets httpOnly cookie, hides password", async () => {
    const res = await request(app).post("/api/auth/register")
      .send({ firstName: "Ada", lastName: "Lovelace", email: "Ada@Example.com", password: "password123" });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe("ada@example.com");
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.body.data.user.username).toMatch(/^adalovelace/);
    const cookie = res.headers["set-cookie"][0];
    expect(cookie).toMatch(/token=/);
    expect(cookie).toMatch(/HttpOnly/i);
    const db = await User.findOne({ email: "ada@example.com" }).select("+password");
    expect(db.password).not.toBe("password123");
    expect(db.password.startsWith("$2")).toBe(true);
  });

  test("register rejects duplicates, bad email, short password, missing fields", async () => {
    const dup = await request(app).post("/api/auth/register").send({ firstName: "A", lastName: "B", email: "ada@example.com", password: "password123" });
    expect(dup.status).toBe(409);
    const bad = await request(app).post("/api/auth/register").send({ firstName: "A", lastName: "B", email: "nope", password: "password123" });
    expect(bad.status).toBe(400);
    const short = await request(app).post("/api/auth/register").send({ firstName: "A", lastName: "B", email: "x@y.com", password: "123" });
    expect(short.status).toBe(400);
    const missing = await request(app).post("/api/auth/register").send({ email: "x@y.com" });
    expect(missing.status).toBe(400);
    expect(missing.body.details.length).toBeGreaterThan(1);
  });

  test("cannot self-assign privileged fields (mass assignment)", async () => {
    const res = await request(app).post("/api/auth/register")
      .send({ firstName: "M", lastName: "A", email: "mass@x.com", password: "password123", active: false, role: "admin" });
    expect(res.status).toBe(400); // role admin not in enum
  });

  test("login works, wrong password and unknown email give same 401", async () => {
    const ok = await request(app).post("/api/auth/login").send({ email: "ada@example.com", password: "password123" });
    expect(ok.status).toBe(200);
    expect(ok.headers["set-cookie"][0]).toMatch(/token=/);
    const wrong = await request(app).post("/api/auth/login").send({ email: "ada@example.com", password: "wrongpass1" });
    const unknown = await request(app).post("/api/auth/login").send({ email: "ghost@example.com", password: "password123" });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.message).toBe(unknown.body.message);
    expect((await request(app).post("/api/auth/login").send({ email: "ada@example.com" })).status).toBe(400);
  });

  test("NoSQL injection in login is blocked", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: { $gt: "" }, password: { $gt: "" } });
    expect(res.status).toBe(400);
    const res2 = await request(app).post("/api/auth/login").send({ email: "ada@example.com", password: { $ne: null } });
    expect(res2.status).toBe(400);
  });

  test("me requires auth; persists via cookie; logout clears it", async () => {
    expect((await request(app).get("/api/auth/me")).status).toBe(401);
    expect((await request(app).get("/api/auth/me").set("Cookie", "token=garbage")).status).toBe(401);
    const { agent, user } = await makeUser();
    const me = await agent.get("/api/auth/me");
    expect(me.status).toBe(200);
    expect(me.body.data.user._id).toBe(user._id);
    const out = await agent.post("/api/auth/logout");
    expect(out.status).toBe(200);
    expect((await agent.get("/api/auth/me")).status).toBe(401);
  });

  test("protected routes reject unauthenticated requests", async () => {
    for (const path of ["/api/posts", "/api/connections", "/api/notifications", "/api/messages/conversations", "/api/jobs", "/api/search?q=a"]) {
      expect((await request(app).get(path)).status).toBe(401);
    }
  });

  test("forgot + reset password flow", async () => {
    const { agent, body } = await makeUser();
    outbox.length = 0;
    const unknown = await request(app).post("/api/auth/forgot-password").send({ email: "nobody@x.com" });
    expect(unknown.status).toBe(200); // no enumeration
    expect(outbox.length).toBe(0);
    const res = await request(app).post("/api/auth/forgot-password").send({ email: body.email });
    expect(res.status).toBe(200);
    expect(outbox).toHaveLength(1);
    const token = outbox[0].text.match(/reset-password\/([a-f0-9]+)/)[1];
    expect((await request(app).post("/api/auth/reset-password/badtoken").send({ password: "newpassword1" })).status).toBe(400);
    expect((await request(app).post(`/api/auth/reset-password/${token}`).send({ password: "short" })).status).toBe(400);
    expect((await request(app).post(`/api/auth/reset-password/${token}`).send({ password: "newpassword1" })).status).toBe(200);
    expect((await request(app).post(`/api/auth/reset-password/${token}`).send({ password: "another1234" })).status).toBe(400); // single use
    expect((await request(app).post("/api/auth/login").send({ email: body.email, password: "password123" })).status).toBe(401);
    expect((await request(app).post("/api/auth/login").send({ email: body.email, password: "newpassword1" })).status).toBe(200);
    expect(agent).toBeDefined();
  });

  test("unknown route returns JSON 404; malformed JSON returns 400", async () => {
    expect((await request(app).get("/api/does-not-exist")).status).toBe(401); // routes are not revealed to anonymous users
    const { agent } = await makeUser();
    const nf = await agent.get("/api/does-not-exist");
    expect(nf.status).toBe(404);
    expect(nf.body.success).toBe(false);
    const bad = await request(app).post("/api/auth/login").set("Content-Type", "application/json").send("{bad json");
    expect(bad.status).toBe(400);
  });
});
