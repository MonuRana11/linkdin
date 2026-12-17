import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { Toaster } from "react-hot-toast";
import App from "./App";
import { store } from "./store";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
        <Toaster position="bottom-center" containerStyle={{ bottom: 76 }} toastOptions={{ duration: 3500, style: { borderRadius: "999px", fontSize: "14px", fontWeight: 500 } }} />
      </BrowserRouter>
    </Provider>
  </StrictMode>
);
