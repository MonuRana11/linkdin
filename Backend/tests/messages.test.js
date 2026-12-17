import http from "http";
import { io as ioClient } from "socket.io-client";
import { app, request, setupDb, teardownDb, makeUser } from "./helpers.js";
import { initSocket, closeSocket } from "../src/socket/index.js";

let server, port;
beforeAll(async () => {
  await setupDb();
  server = http.createServer(app);
  initSocket(server);
  await new Promise((r) => server.listen(0, r));
  port = server.address().port;
});
afterAll(async () => {
  await closeSocket();
  await new Promise((r) => server.close(r));
  await teardownDb();
});

const connect = (token) => new Promise((resolve, reject) => {
  const s = ioClient(`http://127.0.0.1:${port}`, { auth: { token }, transports: ["websocket"], reconnection: false });
  s.on("connect", () => resolve(s));
  s.on("connect_error", reject);
});
const tokenOf = async (u) => {
  const res = await request(app).post("/api/auth/login").send({ email: u.body.email, password: u.body.password });
  return res.headers["set-cookie"][0].match(/token=([^;]+)/)[1];
};
const waitFor = (socket, event) => new Promise((r) => socket.once(event, r));

describe("Messaging (REST)", () => {
  test("send, history, conversations, unread, read receipts", async () => {
    const a = await makeUser();
    const b = await makeUser();
    expect((await a.agent.post("/api/messages").send({ to: a.id, content: "me" })).status).toBe(400);
    expect((await a.agent.post("/api/messages").send({ to: "ffffffffffffffffffffffff", content: "x" })).status).toBe(404);
    expect((await a.agent.post("/api/messages").send({ to: b.id, content: "  " })).status).toBe(400);
    expect((await a.agent.post("/api/messages").send({ content: "no recipient" })).status).toBe(400);
    expect((await a.agent.post("/api/messages").send({ to: b.id, content: "one" })).status).toBe(201);
    expect((await b.agent.post("/api/messages").send({ to: a.id, content: "two" })).status).toBe(201);
    await a.agent.post("/api/messages").send({ to: b.id, content: "three" });

    expect((await b.agent.get("/api/messages/unread-count")).body.data.count).toBe(2);
    const convB = await b.agent.get("/api/messages/conversations");
    expect(convB.body.data.conversations).toHaveLength(1);
    expect(convB.body.data.conversations[0].unreadCount).toBe(2);
    expect(convB.body.data.conversations[0].user._id).toBe(a.id);
    expect(convB.body.data.conversations[0].lastMessage.content).toBe("three");

    const hist = await b.agent.get(`/api/messages/${a.id}`);
    expect(hist.body.data.messages.map((m) => m.content)).toEqual(["one", "two", "three"]);
    expect(hist.body.data.messages[0].createdAt).toBeDefined();
    expect((await b.agent.get("/api/messages/unread-count")).body.data.count).toBe(0); // opening marks read
    const aHist = await a.agent.get(`/api/messages/${b.id}`);
    expect(aHist.body.data.messages.find((m) => m.content === "one").readAt).toBeTruthy();
    expect(aHist.body.data.messages.find((m) => m.content === "two").readAt).toBeNull() ;
    expect((await a.agent.get("/api/messages/unread-count")).body.data.count).toBe(0);

    const c = await makeUser();
    expect((await a.agent.get(`/api/messages/${c.id}`)).body.data.messages).toEqual([]);
    expect((await a.agent.patch(`/api/messages/${c.id}/read`)).status).toBe(404);
    // a third user cannot see the thread
    expect((await c.agent.get(`/api/messages/${a.id}`)).body.data.messages).toEqual([]);
  });
});

describe("Messaging (Socket.IO)", () => {
  test("rejects unauthenticated sockets", async () => {
    await expect(connect(undefined)).rejects.toThrow(/Not authenticated/);
    await expect(connect("garbage")).rejects.toThrow(/Invalid token/);
  });

  test("real-time delivery, typing, presence, read receipt, notification push", async () => {
    const a = await makeUser();
    const b = await makeUser();
    const sa = await connect(await tokenOf(a));
    const cameOnline = waitFor(sa, "presence");
    const sb = await connect(await tokenOf(b));
    expect(await cameOnline).toMatchObject({ userId: b.id, online: true });

    // online status visible through API
    expect((await a.agent.get(`/api/users/${b.id}`)).body.data.online).toBe(true);

    const typing = waitFor(sb, "typing");
    sa.emit("typing", { to: b.id });
    expect((await typing).from).toBe(a.id);
    const stop = waitFor(sb, "stop_typing");
    sa.emit("stop_typing", { to: b.id });
    expect((await stop).from).toBe(a.id);

    const incoming = waitFor(sb, "message:new");
    const notif = waitFor(sb, "notification:new");
    await a.agent.post("/api/messages").send({ to: b.id, content: "live hello" });
    const msg = await incoming;
    expect(msg.content).toBe("live hello");
    expect(msg.sender).toBe(a.id);
    const n = await notif;
    expect(n.type).toBe("message");
    expect(n.sender.firstName).toBe("User");

    const read = waitFor(sa, "message:read");
    await b.agent.get(`/api/messages/${a.id}`);
    expect((await read).by).toBe(b.id);

    const offline = waitFor(sa, "presence");
    sb.close();
    const p = await offline;
    expect(p).toMatchObject({ userId: b.id, online: false });
    expect((await a.agent.get(`/api/users/${b.id}`)).body.data.online).toBe(false);
    sa.close();
  });
});
