import { setupDb, teardownDb, makeUser } from "./helpers.js";

beforeAll(setupDb);
afterAll(teardownDb);

const job = (o = {}) => ({ title: "Backend Engineer", companyName: "Acme Corp", location: "Bengaluru", type: "full-time", description: "Build great APIs with Node.", requirements: ["Node.js"], ...o });

describe("Jobs", () => {
  test("only recruiters can create; validation; company upsert", async () => {
    const user = await makeUser();
    const rec = await makeUser({ role: "recruiter" });
    expect((await user.agent.post("/api/jobs").send(job())).status).toBe(403);
    expect((await rec.agent.post("/api/jobs").send({ title: "x" })).status).toBe(400);
    expect((await rec.agent.post("/api/jobs").send(job({ type: "weird" }))).status).toBe(400);
    const r = await rec.agent.post("/api/jobs").send(job());
    expect(r.status).toBe(201);
    expect(r.body.data.job.company.name).toBe("Acme Corp");
    await rec.agent.post("/api/jobs").send(job({ title: "Frontend Engineer", companyName: "acme corp" }));
    const companies = await user.agent.get("/api/companies");
    expect(companies.body.data.companies).toHaveLength(1); // same company re-used
  });

  test("list, search, filter and paginate", async () => {
    const rec = await makeUser({ role: "recruiter" });
    const seeker = await makeUser();
    await rec.agent.post("/api/jobs").send(job({ title: "Data Analyst", location: "Mumbai", type: "contract", companyName: "Globex" }));
    await rec.agent.post("/api/jobs").send(job({ title: "Design Intern", location: "Remote", type: "internship", companyName: "Globex" }));
    const all = await seeker.agent.get("/api/jobs");
    expect(all.body.data.pagination.total).toBeGreaterThanOrEqual(4);
    expect((await seeker.agent.get("/api/jobs?q=analyst")).body.data.jobs.map((j) => j.title)).toEqual(["Data Analyst"]);
    expect((await seeker.agent.get("/api/jobs?location=mumbai")).body.data.jobs).toHaveLength(1);
    expect((await seeker.agent.get("/api/jobs?type=internship")).body.data.jobs[0].title).toBe("Design Intern");
    expect((await seeker.agent.get("/api/jobs?company=globex")).body.data.jobs).toHaveLength(2);
    expect((await seeker.agent.get("/api/jobs?limit=2")).body.data.jobs).toHaveLength(2);
    expect((await seeker.agent.get("/api/jobs?q=.*")).body.data.jobs).toHaveLength(0); // regex chars escaped
    expect((await seeker.agent.get("/api/jobs?q[$ne]=x")).status).toBe(200); // operator stripped, no crash
  });

  test("apply: success, duplicate, own job, missing job; my applications; details flag", async () => {
    const rec = await makeUser({ role: "recruiter" });
    const seeker = await makeUser();
    const j = (await rec.agent.post("/api/jobs").send(job())).body.data.job;
    expect((await seeker.agent.get(`/api/jobs/${j._id}`)).body.data.hasApplied).toBe(false);
    const a1 = await seeker.agent.post(`/api/jobs/${j._id}/apply`).send({ coverLetter: "Hire me" });
    expect(a1.status).toBe(201);
    expect((await seeker.agent.post(`/api/jobs/${j._id}/apply`).send({})).status).toBe(409);
    expect((await rec.agent.post(`/api/jobs/${j._id}/apply`).send({})).status).toBe(400);
    expect((await seeker.agent.post("/api/jobs/ffffffffffffffffffffffff/apply").send({})).status).toBe(404);
    expect((await seeker.agent.get(`/api/jobs/${j._id}`)).body.data.hasApplied).toBe(true);
    const mine = await seeker.agent.get("/api/jobs/applications/mine");
    expect(mine.body.data.applications).toHaveLength(1);
    expect(mine.body.data.applications[0].job.title).toBe("Backend Engineer");
    expect((await rec.agent.get(`/api/jobs/${j._id}`)).body.data.applicantsCount).toBe(1);
  });

  test("recruiter manages listings: applicants, status, edit, delete; others forbidden", async () => {
    const rec = await makeUser({ role: "recruiter" });
    const other = await makeUser({ role: "recruiter" });
    const seeker = await makeUser();
    const j = (await rec.agent.post("/api/jobs").send(job())).body.data.job;
    const app = (await seeker.agent.post(`/api/jobs/${j._id}/apply`).send({})).body.data.application;

    expect((await seeker.agent.get(`/api/jobs/${j._id}/applications`)).status).toBe(403);
    expect((await other.agent.get(`/api/jobs/${j._id}/applications`)).status).toBe(403);
    const apps = await rec.agent.get(`/api/jobs/${j._id}/applications`);
    expect(apps.body.data.applications[0].applicant.firstName).toBe("User");
    expect((await other.agent.patch(`/api/jobs/applications/${app._id}/status`).send({ status: "rejected" })).status).toBe(403);
    expect((await rec.agent.patch(`/api/jobs/applications/${app._id}/status`).send({ status: "bogus" })).status).toBe(400);
    expect((await rec.agent.patch(`/api/jobs/applications/${app._id}/status`).send({ status: "shortlisted" })).body.data.application.status).toBe("shortlisted");

    const posted = await rec.agent.get("/api/jobs/mine/posted");
    expect(posted.body.data.jobs[0].applicantsCount).toBe(1);
    expect((await seeker.agent.get("/api/jobs/mine/posted")).status).toBe(403);

    expect((await other.agent.put(`/api/jobs/${j._id}`).send({ title: "Hacked" })).status).toBe(403);
    const upd = await rec.agent.put(`/api/jobs/${j._id}`).send({ title: "Senior Backend Engineer", salary: "20 LPA" });
    expect(upd.body.data.job.title).toBe("Senior Backend Engineer");
    expect((await other.agent.delete(`/api/jobs/${j._id}`)).status).toBe(403);
    expect((await rec.agent.delete(`/api/jobs/${j._id}`)).status).toBe(200);
    expect((await seeker.agent.get(`/api/jobs/${j._id}`)).status).toBe(404);
    expect((await seeker.agent.get("/api/jobs/applications/mine")).body.data.applications).toHaveLength(0);
  });
});
