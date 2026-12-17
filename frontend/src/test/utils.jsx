import { render } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { makeStore } from "../store";

export const testUser = { _id: "u1", firstName: "Ada", lastName: "Lovelace", username: "ada1", email: "ada@x.com", role: "user", skills: [], education: [], experience: [], profilePicture: { url: "" }, coverImage: { url: "" } };

export function renderWithProviders(ui, { route = "/", auth = { user: null, initializing: false, serverError: null }, alerts } = {}) {
  const store = makeStore({ auth, ...(alerts && { alerts }) });
  return { store, ...render(<Provider store={store}><MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter></Provider>) };
}
