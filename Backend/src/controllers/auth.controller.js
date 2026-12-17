import crypto from "crypto";
import bcrypt from "bcrypt";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { ok, created } from "../utils/response.js";
import { sendAuthCookie, clearAuthCookie, createResetToken, hashToken } from "../utils/token.js";
import { sendEmail } from "../services/email.service.js";
import { env } from "../config/env.js";

const makeUsername = async (firstName, lastName) => {
  const base = `${firstName}${lastName}`.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 22) || "user";
  for (let i = 0; i < 5; i++) {
    const candidate = `${base}${crypto.randomInt(1000, 99999)}`;
    if (!(await User.exists({ username: candidate }))) return candidate;
  }
  return `${base}${Date.now()}`;
};

export const register = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, password, role } = req.body;
  if (await User.exists({ email })) throw new AppError("An account with this email already exists", 409);

  let username = req.body.username;
  if (username && (await User.exists({ username }))) throw new AppError("Username already taken", 409);
  if (!username) username = await makeUsername(firstName, lastName);

  const user = await User.create({
    firstName, lastName, email, username, role,
    password: await bcrypt.hash(password, 12),
  });
  sendAuthCookie(res, user._id);
  created(res, { user }, "Account created successfully");
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select("+password");
  // Same message for unknown email / wrong password to avoid user enumeration.
  const valid = user && user.active && (await bcrypt.compare(password, user.password));
  if (!valid) throw new AppError("Invalid email or password", 401);
  sendAuthCookie(res, user._id);
  ok(res, { user }, "Logged in successfully");
});

export const logout = (req, res) => {
  clearAuthCookie(res);
  ok(res, {}, "Logged out");
};

export const me = (req, res) => ok(res, { user: req.user });

export const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  // Always answer the same way so attackers cannot discover registered emails.
  if (user) {
    const { raw, hashed } = createResetToken();
    user.resetPasswordToken = hashed;
    user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save({ validateBeforeSave: false });
    const link = `${env.clientUrl}/reset-password/${raw}`;
    await sendEmail({
      to: user.email,
      subject: "Reset your password",
      text: `Hi ${user.firstName},\n\nUse this link to reset your password (valid for 30 minutes):\n${link}\n\nIf you did not request this, ignore this email.`,
    });
  }
  ok(res, {}, "If that email is registered, a reset link has been sent");
});

export const resetPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    resetPasswordToken: hashToken(req.params.token),
    resetPasswordExpires: { $gt: new Date() },
  }).select("+resetPasswordToken +resetPasswordExpires");
  if (!user) throw new AppError("Reset link is invalid or has expired", 400);

  user.password = await bcrypt.hash(req.body.password, 12);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();
  sendAuthCookie(res, user._id);
  ok(res, { user }, "Password reset successful");
});
