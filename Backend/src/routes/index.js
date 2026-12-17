import { Router } from "express";
import multer from "multer";
import { protect, restrictTo } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { imageUpload } from "../middleware/upload.js";
import { authLimiter } from "../middleware/rateLimit.js";
import * as v from "../validators/index.js";
import * as auth from "../controllers/auth.controller.js";
import * as users from "../controllers/user.controller.js";
import * as posts from "../controllers/post.controller.js";
import * as conn from "../controllers/connection.controller.js";
import * as msg from "../controllers/message.controller.js";
import * as notif from "../controllers/notification.controller.js";
import * as jobs from "../controllers/job.controller.js";
import * as companies from "../controllers/company.controller.js";
import { search } from "../controllers/search.controller.js";

const router = Router();
const id = validate(v.idParam("id"), "params");

// ---- Auth
const a = Router();
a.post("/register", authLimiter, validate(v.registerSchema), auth.register);
a.post("/login", authLimiter, validate(v.loginSchema), auth.login);
a.post("/logout", auth.logout);
a.get("/me", protect, auth.me);
a.post("/forgot-password", authLimiter, validate(v.forgotSchema), auth.forgotPassword);
a.post("/reset-password/:token", authLimiter, validate(v.resetSchema), auth.resetPassword);
router.use("/auth", a);

// Everything below requires a logged-in user.
router.use(protect);

// ---- Users / profile
const u = Router();
u.get("/suggestions", users.suggestions);
u.put("/me", validate(v.profileSchema), users.updateMe);
u.post("/me/avatar", imageUpload("image"), users.updateAvatar);
u.delete("/me/avatar", users.removeImage("profilePicture"));
u.post("/me/cover", imageUpload("image"), users.updateCover);
u.delete("/me/cover", users.removeImage("coverImage"));
u.post("/me/skills", validate(v.skillSchema), users.addSkill);
u.delete("/me/skills/:skill", users.removeSkill);
u.post("/me/education", validate(v.educationSchema), users.education.add);
u.put("/me/education/:itemId", validate(v.educationSchema.partial()), users.education.update);
u.delete("/me/education/:itemId", users.education.remove);
u.post("/me/experience", validate(v.experienceSchema), users.experience.add);
u.put("/me/experience/:itemId", validate(v.experienceSchema.partial()), users.experience.update);
u.delete("/me/experience/:itemId", users.experience.remove);
u.get("/:idOrUsername", users.getUser);
router.use("/users", u);

// ---- Posts
const p = Router();
p.get("/", posts.getFeed);
p.post("/", imageUpload("image"), validate(v.postSchema), posts.createPost);
p.get("/:id", id, posts.getPost);
p.put("/:id", id, validate(v.postUpdateSchema), posts.updatePost);
p.delete("/:id", id, posts.deletePost);
p.post("/:id/like", id, posts.toggleLike);
p.post("/:id/share", id, validate(v.postSchema), posts.sharePost);
p.get("/:id/comments", id, posts.getComments);
p.post("/:id/comments", id, validate(v.commentSchema), posts.addComment);
p.delete("/:id/comments/:commentId", validate(v.idParam("id").extend({ commentId: v.idParam("x").shape.x }), "params"), posts.deleteComment);
router.use("/posts", p);

// ---- Connections
const c = Router();
c.get("/", conn.listConnections);
c.get("/pending", conn.pendingReceived);
c.get("/sent", conn.pendingSent);
c.post("/request/:userId", validate(v.idParam("userId"), "params"), conn.sendRequest);
c.put("/:id/accept", id, conn.acceptRequest);
c.put("/:id/reject", id, conn.rejectRequest);
c.delete("/:id/cancel", id, conn.cancelRequest);
c.delete("/user/:userId", validate(v.idParam("userId"), "params"), conn.removeConnection);
router.use("/connections", c);

// ---- Messages
const m = Router();
m.get("/conversations", msg.listConversations);
m.get("/unread-count", msg.unreadCount);
m.post("/", validate(v.messageSchema), msg.sendMessage);
m.get("/:userId", validate(v.idParam("userId"), "params"), msg.getHistory);
m.patch("/:userId/read", validate(v.idParam("userId"), "params"), msg.markRead);
router.use("/messages", m);

// ---- Notifications
const n = Router();
n.get("/", notif.list);
n.get("/unread-count", notif.unreadCount);
n.patch("/read-all", notif.markAllRead);
n.patch("/:id/read", id, notif.markRead);
n.delete("/:id", id, notif.remove);
router.use("/notifications", n);

// ---- Jobs
const j = Router();
j.get("/", jobs.listJobs);
j.get("/mine/posted", restrictTo("recruiter"), jobs.myPostedJobs);
j.get("/applications/mine", jobs.myApplications);
j.patch("/applications/:id/status", id, restrictTo("recruiter"), validate(v.applicationStatusSchema), jobs.updateApplicationStatus);
j.post("/", restrictTo("recruiter"), validate(v.jobSchema), jobs.createJob);
j.get("/:id", id, jobs.getJob);
j.put("/:id", id, restrictTo("recruiter"), validate(v.jobUpdateSchema), jobs.updateJob);
j.delete("/:id", id, restrictTo("recruiter"), jobs.deleteJob);
j.post("/:id/apply", id, validate(v.applySchema), jobs.apply);
j.get("/:id/applications", id, restrictTo("recruiter"), jobs.jobApplications);
router.use("/jobs", j);

// ---- Companies & search
router.get("/companies", companies.listCompanies);
router.get("/companies/:id", id, companies.getCompany);
router.get("/search", search);

export default router;
