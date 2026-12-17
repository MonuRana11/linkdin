import { setupDb, teardownDb, makeUser } from "./helpers.js";

beforeAll(setupDb);
afterAll(teardownDb);

describe("Global search", () => {
  test("searches users, posts, jobs and companies with filters and pagination", async () => {
    const rec = await makeUser({ role: "recruiter", firstName: "Zoe", lastName: "Quartz" });
    const me = await makeUser({ firstName: "Mia", lastName: "Searcher" });
    await rec.agent.put("/api/users/me").send({ headline: "Talent Partner", location: "Pune" });
    for (let i = 0; i < 12; i++) await makeUser({ firstName: `Quartzling${i}`, lastName: "Test" });
    await rec.agent.post("/api/posts").send({ content: "Hiring quartz engineers!" });
    await rec.agent.post("/api/jobs").send({ title: "Quartz Engineer", companyName: "Quartz Labs", location: "Pune", type: "remote", description: "Work on quartz things all day." });

    const all = await me.agent.get("/api/search?q=quartz");
    expect(all.status).toBe(200);
    const { results, totals } = all.body.data;
    expect(results.users.length).toBe(5); // top 5 in 'all' mode
    expect(totals.users).toBe(13);
    expect(results.posts[0].content).toMatch(/quartz/i);
    expect(results.jobs[0].title).toBe("Quartz Engineer");
    expect(results.companies[0].name).toBe("Quartz Labs");
    expect(results.users[0].password).toBeUndefined();

    const p1 = await me.agent.get("/api/search?q=quartz&type=users&limit=10&page=1");
    const p2 = await me.agent.get("/api/search?q=quartz&type=users&limit=10&page=2");
    expect(p1.body.data.results.users).toHaveLength(10);
    expect(p2.body.data.results.users).toHaveLength(3);
    expect(p1.body.data.pagination.pages).toBe(2);

    expect((await me.agent.get("/api/search?q=quartz&type=users&location=pune")).body.data.results.users).toHaveLength(1);
    expect((await me.agent.get("/api/search?q=quartz&type=jobs&jobType=remote")).body.data.results.jobs).toHaveLength(1);
    expect((await me.agent.get("/api/search?q=quartz&type=jobs&jobType=contract")).body.data.results.jobs).toHaveLength(0);
    expect((await me.agent.get("/api/search?q=zzzznothing")).body.data.totals).toEqual({ users: 0, posts: 0, jobs: 0, companies: 0 });
    expect((await me.agent.get("/api/search?q=(unclosed[")).status).toBe(200); // regex injection safe
    expect((await me.agent.get("/api/search?q[$regex]=.*")).status).toBe(200);
  });
});
