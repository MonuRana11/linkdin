import { setupDb, teardownDb, makeUser, fakeStorage, PNG } from "./helpers.js";

beforeAll(setupDb);
afterAll(teardownDb);

describe("Posts", () => {
  test("create text post, image post, validation", async () => {
    const { agent } = await makeUser();
    const t = await agent.post("/api/posts").send({ content: "Hello world" });
    expect(t.status).toBe(201);
    expect(t.body.data.post.author.firstName).toBe("User");
    expect(t.body.data.post.likedByMe).toBe(false);
    const img = await agent.post("/api/posts").field("content", "pic").attach("image", PNG, { filename: "p.png", contentType: "image/png" });
    expect(img.status).toBe(201);
    expect(img.body.data.post.image.url).toMatch(/posts/);
    const onlyImg = await agent.post("/api/posts").attach("image", PNG, { filename: "p.png", contentType: "image/png" });
    expect(onlyImg.status).toBe(201);
    expect((await agent.post("/api/posts").send({})).status).toBe(400);
    expect((await agent.post("/api/posts").send({ content: "x".repeat(3001) })).status).toBe(400);
    expect((await agent.post("/api/posts").attach("image", Buffer.from("x"), { filename: "a.pdf", contentType: "application/pdf" })).status).toBe(400);
  });

  test("feed is newest-first and paginated", async () => {
    const { agent } = await makeUser();
    for (let i = 1; i <= 5; i++) await agent.post("/api/posts").send({ content: `feed-${i}` });
    const p1 = await agent.get("/api/posts?limit=3&page=1");
    expect(p1.body.data.posts).toHaveLength(3);
    expect(p1.body.data.posts[0].content).toBe("feed-5");
    expect(p1.body.data.pagination.hasMore).toBe(true);
    const all = await agent.get("/api/posts?limit=50");
    const times = all.body.data.posts.map((p) => new Date(p.createdAt).getTime());
    expect(times).toEqual([...times].sort((a, b) => b - a));
    const last = await agent.get(`/api/posts?limit=3&page=${p1.body.data.pagination.pages}`);
    expect(last.body.data.pagination.hasMore).toBe(false);
  });

  test("only the owner can edit or delete; delete cleans image + comments", async () => {
    const a = await makeUser();
    const b = await makeUser();
    const post = (await a.agent.post("/api/posts").field("content", "mine").attach("image", PNG, { filename: "p.png", contentType: "image/png" })).body.data.post;
    expect((await b.agent.put(`/api/posts/${post._id}`).send({ content: "hacked" })).status).toBe(403);
    expect((await b.agent.delete(`/api/posts/${post._id}`)).status).toBe(403);
    const upd = await a.agent.put(`/api/posts/${post._id}`).send({ content: "edited" });
    expect(upd.body.data.post.content).toBe("edited");
    expect(upd.body.data.post.edited).toBe(true);
    expect((await a.agent.put(`/api/posts/${post._id}`).send({ content: "" })).status).toBe(400);
    await b.agent.post(`/api/posts/${post._id}/comments`).send({ content: "nice" });
    fakeStorage.destroyed.length = 0;
    expect((await a.agent.delete(`/api/posts/${post._id}`)).status).toBe(200);
    expect(fakeStorage.destroyed).toEqual([post.image.publicId]);
    expect((await a.agent.get(`/api/posts/${post._id}`)).status).toBe(404);
    expect((await a.agent.get("/api/posts/notanid")).status).toBe(400);
  });

  test("like / unlike toggles and counts", async () => {
    const a = await makeUser();
    const b = await makeUser();
    const post = (await a.agent.post("/api/posts").send({ content: "like me" })).body.data.post;
    let r = await b.agent.post(`/api/posts/${post._id}/like`);
    expect(r.body.data).toEqual({ liked: true, likesCount: 1 });
    r = await a.agent.post(`/api/posts/${post._id}/like`);
    expect(r.body.data.likesCount).toBe(2);
    const view = await b.agent.get(`/api/posts/${post._id}`);
    expect(view.body.data.post.likedByMe).toBe(true);
    expect(view.body.data.post.likes).toBeUndefined(); // no leaking of liker ids
    r = await b.agent.post(`/api/posts/${post._id}/like`);
    expect(r.body.data).toEqual({ liked: false, likesCount: 1 });
    expect((await b.agent.post("/api/posts/ffffffffffffffffffffffff/like")).status).toBe(404);
  });

  test("comments: add, list, validation, delete permissions", async () => {
    const a = await makeUser();
    const b = await makeUser();
    const c = await makeUser();
    const post = (await a.agent.post("/api/posts").send({ content: "discuss" })).body.data.post;
    const c1 = (await b.agent.post(`/api/posts/${post._id}/comments`).send({ content: "first" })).body.data.comment;
    const c2 = (await c.agent.post(`/api/posts/${post._id}/comments`).send({ content: "second" })).body.data.comment;
    expect((await b.agent.post(`/api/posts/${post._id}/comments`).send({ content: " " })).status).toBe(400);
    const list = await a.agent.get(`/api/posts/${post._id}/comments`);
    expect(list.body.data.comments.map((x) => x.content)).toEqual(["second", "first"]);
    expect((await a.agent.get(`/api/posts/${post._id}`)).body.data.post.commentsCount).toBe(2);
    expect((await c.agent.delete(`/api/posts/${post._id}/comments/${c1._id}`)).status).toBe(403);
    expect((await b.agent.delete(`/api/posts/${post._id}/comments/${c1._id}`)).status).toBe(200);
    expect((await a.agent.delete(`/api/posts/${post._id}/comments/${c2._id}`)).status).toBe(200); // post owner moderates
    expect((await a.agent.delete(`/api/posts/${post._id}/comments/${c2._id}`)).status).toBe(404);
    expect((await a.agent.get(`/api/posts/${post._id}`)).body.data.post.commentsCount).toBe(0);
  });

  test("share creates a post referencing the original (no chains)", async () => {
    const a = await makeUser();
    const b = await makeUser();
    const orig = (await a.agent.post("/api/posts").send({ content: "original" })).body.data.post;
    const s1 = await b.agent.post(`/api/posts/${orig._id}/share`).send({ content: "must read" });
    expect(s1.status).toBe(201);
    expect(s1.body.data.post.sharedFrom.content).toBe("original");
    const s2 = await a.agent.post(`/api/posts/${s1.body.data.post._id}/share`).send({});
    expect(s2.body.data.post.sharedFrom._id).toBe(orig._id);
    expect((await a.agent.get(`/api/posts/${orig._id}`)).body.data.post.sharesCount).toBe(2);
  });
});
