import nodemailer from "nodemailer";
import { env } from "../config/env.js";

export const outbox = []; // inspected by tests

export const sendEmail = async ({ to, subject, text }) => {
  if (env.isTest) {
    outbox.push({ to, subject, text });
    return;
  }
  if (!env.smtp.host) {
    // No SMTP configured: print to server log so password reset still works in development.
    console.log(`\n[email:dev] To: ${to}\nSubject: ${subject}\n${text}\n`);
    return;
  }
  const transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
  });
  await transporter.sendMail({ from: env.smtp.from, to, subject, text });
};
