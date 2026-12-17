import { app, request, setupDb, teardownDb, makeUser, fakeStorage, PNG } from "./helpers.js";

beforeAll(setupDb);
afterAll(teardownDb);

describe("Profile", () => {
  test("update profile, validate fields, reject unknown/privileged fields", async () => {
    const { agent } = await makeUser();
    const res = await agent.put("/api/users/me").send({ headline: "Engineer", about: "Hi", location: "Delhi", phone: "+91 98765 43210", socialLinks: { github: "https://github.com/x" } });
    expect(res.status).toBe(200);
    expect(res.body.data.user.headline).toBe("Engineer");
    expect(res.body.data.user.socialLinks.github).toBe("https://github.com/x");
    expect((await agent.put("/api/users/me").send({ phone: "abc!!" })).status).toBe(400);
    expect((await agent.put("/api/users/me").send({ role: "recruiter" })).status).toBe(400);
    expect((await agent.put("/api/users/me").send({ email: "x@y.com" })).status).toBe(400);
    expect((await agent.put("/api/users/me").send({ firstName: "" })).status).toBe(400);
  });

  test("html is stripped from input", async () => {
    const { agent } = await makeUser();
    const res = await agent.put("/api/users/me").send({ about: "<script>alert(1)</script>Hello" });
    expect(res.body.data.user.about).toBe("alert(1)Hello");
  });

  test("skills add/remove with duplicate protection", async () => {
    const { agent } = await makeUser();
    expect((await agent.post("/api/users/me/skills").send({ skill: "React" })).status).toBe(200);
    expect((await agent.post("/api/users/me/skills").send({ skill: "react" })).status).toBe(409);
    expect((await agent.post("/api/users/me/skills").send({ skill: "" })).status).toBe(400);
    const del = await agent.delete("/api/users/me/skills/React");
    expect(del.body.data.user.skills).toEqual([]);
    expect((await agent.delete("/api/users/me/skills/Nope")).status).toBe(404);
  });

  test("education & experience CRUD", async () => {
    const { agent } = await makeUser();
    let r = await agent.post("/api/users/me/education").send({ school: "IIT Delhi", degree: "BTech", startYear: 2018, endYear: 2022 });
    expect(r.status).toBe(200);
    const eid = r.body.data.user.education[0]._id;
    r = await agent.put(`/api/users/me/education/${eid}`).send({ degree: "MTech" });
    expect(r.body.data.user.education[0].degree).toBe("MTech");
    expect((await agent.post("/api/users/me/education").send({ degree: "x" })).status).toBe(400);
    r = await agent.delete(`/api/users/me/education/${eid}`);
    expect(r.body.data.user.education).toHaveLength(0);
    expect((await agent.delete(`/api/users/me/education/${eid}`)).status).toBe(404);

    r = await agent.post("/api/users/me/experience").send({ title: "Dev", company: "Acme", current: true, startDate: "2022-01-01" });
    expect(r.status).toBe(200);
    const xid = r.body.data.user.experience[0]._id;
    expect((await agent.post("/api/users/me/experience").send({ title: "Dev" })).status).toBe(400);
    r = await agent.delete(`/api/users/me/experience/${xid}`);
    expect(r.body.data.user.experience).toHaveLength(0);
  });

  test("view other profile hides email/phone, shows connection status; by username too; 404s", async () => {
    const a = await makeUser();
    const b = await makeUser();
    await b.agent.put("/api/users/me").send({ phone: "12345" });
    const r = await a.agent.get(`/api/users/${b.id}`);
    expect(r.status).toBe(200);
    expect(r.body.data.user.email).toBeUndefined();
    expect(r.body.data.user.phone).toBeUndefined();
    expect(r.body.data.connectionStatus).toBe("none");
    const byName = await a.agent.get(`/api/users/${b.user.username}`);
    expect(byName.body.data.user._id).toBe(b.id);
    const self = await a.agent.get(`/api/users/${a.id}`);
    expect(self.body.data.user.email).toBe(a.body.email.toLowerCase());
    expect(self.body.data.connectionStatus).toBe("self");
    expect((await a.agent.get("/api/users/ffffffffffffffffffffffff")).status).toBe(404);
    expect((await a.agent.get("/api/users/nobody-here")).status).toBe(404);
  });
});

describe("Image uploads (Cloudinary layer)", () => {
  test("avatar upload stores url/publicId and deletes the replaced image", async () => {
    const { agent } = await makeUser();
    fakeStorage.destroyed.length = 0;
    const r1 = await agent.post("/api/users/me/avatar").attach("image", PNG, { filename: "a.png", contentType: "image/png" });
    expect(r1.status).toBe(200);
    const first = r1.body.data.user.profilePicture;
    expect(first.url).toMatch(/^https:\/\/res\.cloudinary\.com/);
    expect(first.publicId).toMatch(/avatars/);
    expect(fakeStorage.destroyed).toHaveLength(0);
    const r2 = await agent.post("/api/users/me/avatar").attach("image", PNG, { filename: "b.png", contentType: "image/png" });
    expect(r2.body.data.user.profilePicture.publicId).not.toBe(first.publicId);
    expect(fakeStorage.destroyed).toEqual([first.publicId]); // old asset cleaned up
    const rm = await agent.delete("/api/users/me/avatar");
    expect(rm.body.data.user.profilePicture.url).toBe("");
    expect(fakeStorage.destroyed).toHaveLength(2);
  });

  test("cover upload works and goes to covers folder", async () => {
    const { agent } = await makeUser();
    const r = await agent.post("/api/users/me/cover").attach("image", PNG, { filename: "c.png", contentType: "image/png" });
    expect(r.status).toBe(200);
    expect(r.body.data.user.coverImage.publicId).toMatch(/covers/);
  });

  test("rejects non-image, oversized, and missing files; surfaces provider failure", async () => {
    const { agent } = await makeUser();
    const txt = await agent.post("/api/users/me/avatar").attach("image", Buffer.from("hello"), { filename: "x.txt", contentType: "text/plain" });
    expect(txt.status).toBe(400);
    const exe = await agent.post("/api/users/me/avatar").attach("image", Buffer.from("MZ"), { filename: "x.png", contentType: "application/x-msdownload" });
    expect(exe.status).toBe(400);
    const big = await agent.post("/api/users/me/avatar").attach("image", Buffer.alloc(5 * 1024 * 1024 + 10), { filename: "big.png", contentType: "image/png" });
    expect(big.status).toBe(413);
    expect((await agent.post("/api/users/me/avatar")).status).toBe(400);
    fakeStorage.fail = true;
    const down = await agent.post("/api/users/me/avatar").attach("image", PNG, { filename: "a.png", contentType: "image/png" });
    fakeStorage.fail = false;
    expect(down.status).toBe(502);
    const me = await agent.get("/api/auth/me");
    expect(me.body.data.user.profilePicture.url).toBe(""); // nothing saved on failure
  });

  test("unauthenticated upload is rejected", async () => {
    const r = await request(app).post("/api/users/me/avatar").attach("image", PNG, { filename: "a.png", contentType: "image/png" });
    expect(r.status).toBe(401);
  });
});
