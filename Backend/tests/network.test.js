import { setupDb, teardownDb, makeUser } from "./helpers.js";

beforeAll(setupDb);
afterAll(teardownDb);

describe("Networking", () => {
  test("full request lifecycle: send, duplicate guard, accept, list, remove", async () => {
    const a = await makeUser();
    const b = await makeUser();
    expect((await a.agent.post(`/api/connections/request/${a.id}`)).status).toBe(400); // self
    expect((await a.agent.post("/api/connections/request/ffffffffffffffffffffffff")).status).toBe(404);
    expect((await a.agent.post("/api/connections/request/bad")).status).toBe(400);
    const req = await a.agent.post(`/api/connections/request/${b.id}`);
    expect(req.status).toBe(201);
    expect((await a.agent.post(`/api/connections/request/${b.id}`)).status).toBe(409);
    expect((await b.agent.post(`/api/connections/request/${a.id}`)).status).toBe(409); // reverse duplicate

    const pending = await b.agent.get("/api/connections/pending");
    expect(pending.body.data.requests).toHaveLength(1);
    expect(pending.body.data.requests[0].requester.firstName).toBe("User");
    expect((await a.agent.get("/api/connections/sent")).body.data.requests).toHaveLength(1);
    expect((await a.agent.get(`/api/users/${b.id}`)).body.data.connectionStatus).toBe("pending_sent");
    expect((await b.agent.get(`/api/users/${a.id}`)).body.data.connectionStatus).toBe("pending_received");

    const cid = req.body.data.connection._id;
    expect((await a.agent.put(`/api/connections/${cid}/accept`)).status).toBe(403); // requester cannot accept
    expect((await b.agent.put(`/api/connections/${cid}/accept`)).status).toBe(200);
    expect((await b.agent.put(`/api/connections/${cid}/accept`)).status).toBe(400);
    expect((await a.agent.post(`/api/connections/request/${b.id}`)).status).toBe(409);

    for (const x of [a, b]) {
      const list = await x.agent.get("/api/connections");
      expect(list.body.data.connections).toHaveLength(1);
    }
    expect((await a.agent.get("/api/connections")).body.data.connections[0].user._id).toBe(b.id);
    expect((await a.agent.get(`/api/users/${b.id}`)).body.data.connectionsCount).toBe(1);

    expect((await a.agent.delete(`/api/connections/user/${b.id}`)).status).toBe(200);
    expect((await a.agent.get("/api/connections")).body.data.connections).toHaveLength(0);
    expect((await a.agent.delete(`/api/connections/user/${b.id}`)).status).toBe(404);
    expect((await a.agent.post(`/api/connections/request/${b.id}`)).status).toBe(201); // can reconnect
  });

  test("reject and cancel", async () => {
    const a = await makeUser();
    const b = await makeUser();
    const c = await makeUser();
    const r1 = await a.agent.post(`/api/connections/request/${b.id}`);
    expect((await a.agent.put(`/api/connections/${r1.body.data.connection._id}/reject`)).status).toBe(403);
    expect((await b.agent.put(`/api/connections/${r1.body.data.connection._id}/reject`)).status).toBe(200);
    expect((await b.agent.get("/api/connections/pending")).body.data.requests).toHaveLength(0);

    const r2 = await a.agent.post(`/api/connections/request/${c.id}`);
    const id2 = r2.body.data.connection._id;
    expect((await b.agent.delete(`/api/connections/${id2}/cancel`)).status).toBe(403);
    expect((await c.agent.delete(`/api/connections/${id2}/cancel`)).status).toBe(403); // recipient uses reject
    expect((await a.agent.delete(`/api/connections/${id2}/cancel`)).status).toBe(200);
    expect((await a.agent.delete(`/api/connections/${id2}/cancel`)).status).toBe(404);
  });

  test("people you may know excludes self and existing relations, ranks mutuals first", async () => {
    const me = await makeUser();
    const friend = await makeUser();
    const fof = await makeUser();
    const stranger = await makeUser();
    const pending = await makeUser();
    const r = await me.agent.post(`/api/connections/request/${friend.id}`);
    await friend.agent.put(`/api/connections/${r.body.data.connection._id}/accept`);
    const r2 = await friend.agent.post(`/api/connections/request/${fof.id}`);
    await fof.agent.put(`/api/connections/${r2.body.data.connection._id}/accept`);
    await me.agent.post(`/api/connections/request/${pending.id}`);

    const res = await me.agent.get("/api/users/suggestions");
    const ids = res.body.data.users.map((u) => u._id);
    expect(ids).not.toContain(me.id);
    expect(ids).not.toContain(friend.id);
    expect(ids).not.toContain(pending.id);
    expect(ids).toContain(stranger.id);
    expect(ids[0]).toBe(fof.id);
    expect(res.body.data.users[0].mutualConnections).toBe(1);
  });
});

describe("Notifications", () => {
  test("generated for requests, accepts, likes, comments, messages; read/unread flows", async () => {
    const a = await makeUser();
    const b = await makeUser();
    const req = await a.agent.post(`/api/connections/request/${b.id}`);
    await b.agent.put(`/api/connections/${req.body.data.connection._id}/accept`);
    const post = (await b.agent.post("/api/posts").send({ content: "p" })).body.data.post;
    await a.agent.post(`/api/posts/${post._id}/like`);
    await a.agent.post(`/api/posts/${post._id}/comment`.replace("comment", "comments")).send({ content: "c" });
    await a.agent.post("/api/messages").send({ to: b.id, content: "hey" });

    const bn = await b.agent.get("/api/notifications");
    expect(bn.body.data.notifications.map((n) => n.type).sort()).toEqual(["comment", "connection_request", "like", "message"]);
    expect(bn.body.data.unreadCount).toBe(4);
    expect(bn.body.data.notifications[0].sender.firstName).toBe("User");
    const an = await a.agent.get("/api/notifications");
    expect(an.body.data.notifications.map((n) => n.type)).toEqual(["connection_accepted"]);

    // no self notification + no duplicate like notification
    await b.agent.post(`/api/posts/${post._id}/like`);
    await a.agent.post(`/api/posts/${post._id}/like`); // unlike
    await a.agent.post(`/api/posts/${post._id}/like`); // like again
    expect((await b.agent.get("/api/notifications")).body.data.notifications.filter((n) => n.type === "like")).toHaveLength(1);
    expect((await b.agent.get("/api/notifications")).body.data.notifications.every((n) => String(n.sender._id) !== b.id)).toBe(true);

    expect((await b.agent.get("/api/notifications/unread-count")).body.data.count).toBe(4);
    const first = bn.body.data.notifications[0]._id;
    expect((await b.agent.patch(`/api/notifications/${first}/read`)).body.data.notification.read).toBe(true);
    expect((await a.agent.patch(`/api/notifications/${first}/read`)).status).toBe(404); // not yours
    expect((await b.agent.patch("/api/notifications/read-all")).status).toBe(200);
    expect((await b.agent.get("/api/notifications/unread-count")).body.data.count).toBe(0);
    expect((await b.agent.delete(`/api/notifications/${first}`)).status).toBe(200);
    expect((await b.agent.get("/api/notifications")).body.data.pagination.total).toBe(3);
  });
});
