import api from "./client";

const data = (p) => p.then((r) => r.data.data);
const form = (file, field = "image") => { const f = new FormData(); f.append(field, file); return f; };

export const authApi = {
  register: (body) => data(api.post("/auth/register", body)),
  login: (body) => data(api.post("/auth/login", body)),
  logout: () => data(api.post("/auth/logout")),
  me: () => data(api.get("/auth/me")),
  forgot: (email) => data(api.post("/auth/forgot-password", { email })),
  reset: (token, password) => data(api.post(`/auth/reset-password/${token}`, { password })),
};

export const userApi = {
  get: (idOrUsername) => data(api.get(`/users/${idOrUsername}`)),
  update: (body) => data(api.put("/users/me", body)),
  uploadAvatar: (file) => data(api.post("/users/me/avatar", form(file))),
  uploadCover: (file) => data(api.post("/users/me/cover", form(file))),
  removeAvatar: () => data(api.delete("/users/me/avatar")),
  removeCover: () => data(api.delete("/users/me/cover")),
  addSkill: (skill) => data(api.post("/users/me/skills", { skill })),
  removeSkill: (skill) => data(api.delete(`/users/me/skills/${encodeURIComponent(skill)}`)),
  addEducation: (body) => data(api.post("/users/me/education", body)),
  removeEducation: (id) => data(api.delete(`/users/me/education/${id}`)),
  addExperience: (body) => data(api.post("/users/me/experience", body)),
  removeExperience: (id) => data(api.delete(`/users/me/experience/${id}`)),
  suggestions: (limit = 10) => data(api.get("/users/suggestions", { params: { limit } })),
};

export const postApi = {
  feed: (params) => data(api.get("/posts", { params })),
  get: (id) => data(api.get(`/posts/${id}`)),
  create: ({ content, image }) => {
    const f = new FormData();
    if (content) f.append("content", content);
    if (image) f.append("image", image);
    return data(api.post("/posts", f));
  },
  update: (id, content) => data(api.put(`/posts/${id}`, { content })),
  remove: (id) => data(api.delete(`/posts/${id}`)),
  like: (id) => data(api.post(`/posts/${id}/like`)),
  share: (id, content) => data(api.post(`/posts/${id}/share`, { content })),
  comments: (id, params) => data(api.get(`/posts/${id}/comments`, { params })),
  addComment: (id, content) => data(api.post(`/posts/${id}/comments`, { content })),
  removeComment: (id, commentId) => data(api.delete(`/posts/${id}/comments/${commentId}`)),
};

export const connectionApi = {
  list: () => data(api.get("/connections")),
  pending: () => data(api.get("/connections/pending")),
  sent: () => data(api.get("/connections/sent")),
  request: (userId) => data(api.post(`/connections/request/${userId}`)),
  accept: (id) => data(api.put(`/connections/${id}/accept`)),
  reject: (id) => data(api.put(`/connections/${id}/reject`)),
  cancel: (id) => data(api.delete(`/connections/${id}/cancel`)),
  remove: (userId) => data(api.delete(`/connections/user/${userId}`)),
};

export const messageApi = {
  conversations: () => data(api.get("/messages/conversations")),
  history: (userId, params) => data(api.get(`/messages/${userId}`, { params })),
  send: (to, content) => data(api.post("/messages", { to, content })),
  markRead: (userId) => data(api.patch(`/messages/${userId}/read`)),
  unreadCount: () => data(api.get("/messages/unread-count")),
};

export const notificationApi = {
  list: (params) => data(api.get("/notifications", { params })),
  unreadCount: () => data(api.get("/notifications/unread-count")),
  markRead: (id) => data(api.patch(`/notifications/${id}/read`)),
  markAllRead: () => data(api.patch("/notifications/read-all")),
  remove: (id) => data(api.delete(`/notifications/${id}`)),
};

export const jobApi = {
  list: (params) => data(api.get("/jobs", { params })),
  get: (id) => data(api.get(`/jobs/${id}`)),
  create: (body) => data(api.post("/jobs", body)),
  update: (id, body) => data(api.put(`/jobs/${id}`, body)),
  remove: (id) => data(api.delete(`/jobs/${id}`)),
  apply: (id, coverLetter) => data(api.post(`/jobs/${id}/apply`, { coverLetter })),
  myApplications: () => data(api.get("/jobs/applications/mine")),
  myPosted: () => data(api.get("/jobs/mine/posted")),
  applicants: (id) => data(api.get(`/jobs/${id}/applications`)),
  setStatus: (applicationId, status) => data(api.patch(`/jobs/applications/${applicationId}/status`, { status })),
};

export const searchApi = { search: (params) => data(api.get("/search", { params })) };
