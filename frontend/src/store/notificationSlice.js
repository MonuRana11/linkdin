import { createSlice } from "@reduxjs/toolkit";

const slice = createSlice({
  name: "alerts",
  initialState: { notifications: 0, messages: 0, online: {}, toasts: [] },
  reducers: {
    setNotificationCount: (s, a) => { s.notifications = a.payload; },
    bumpNotifications: (s) => { s.notifications += 1; },
    setMessageCount: (s, a) => { s.messages = Math.max(a.payload, 0); },
    bumpMessages: (s) => { s.messages += 1; },
    setOnlineList: (s, a) => { s.online = Object.fromEntries(a.payload.map((id) => [id, true])); },
    setPresence: (s, a) => { s.online[a.payload.userId] = a.payload.online; },
  },
});
export const { setNotificationCount, bumpNotifications, setMessageCount, bumpMessages, setOnlineList, setPresence } = slice.actions;
export default slice.reducer;
