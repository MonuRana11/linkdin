import { configureStore } from "@reduxjs/toolkit";
import auth from "./authSlice";
import alerts from "./notificationSlice";

export const makeStore = (preloaded) => configureStore({ reducer: { auth, alerts }, preloadedState: preloaded });
export const store = makeStore();
