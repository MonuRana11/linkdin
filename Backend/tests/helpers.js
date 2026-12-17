import request from "supertest";
import mongoose from "mongoose";
import app from "../src/app.js";
import { connectDB } from "../src/config/db.js";
import { storage } from "../src/services/storage.service.js";

export { app, request };

export const fakeStorage = { uploads: [], destroyed: [], fail: false };
storage.__testing = true;
storage.upload = async (buffer, folder) => {
  if (fakeStorage.fail) throw new Error("network down");
  const n = fakeStorage.uploads.length + 1;
  const r = { secure_url: `https://res.cloudinary.com/test/${folder}/img${n}.png`, public_id: `linkedin-clone/${folder}/img${n}` };
  fakeStorage.uploads.push({ size: buffer.length, folder, ...r });
  return r;
};
storage.destroy = async (publicId) => { fakeStorage.destroyed.push(publicId); return { result: "ok" }; };

export const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

export const setupDb = async () => {
  await connectDB();
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
};
export const teardownDb = async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
};

let counter = 0;
/** Registers a user and returns a supertest agent holding the auth cookie. */
export const makeUser = async (overrides = {}) => {
  counter += 1;
  const body = {
    firstName: "User", lastName: `Number${counter}`, email: `user${counter}@test.com`,
    password: "password123", ...overrides,
  };
  const agent = request.agent(app);
  const res = await agent.post("/api/auth/register").send(body);
  if (res.status !== 201) throw new Error(`makeUser failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { agent, user: res.body.data.user, id: res.body.data.user._id, body };
};
