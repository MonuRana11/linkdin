import { Route, Routes } from "react-router-dom";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import Login from "../pages/Login";
import Register, { validateRegister } from "../pages/Register";
import { renderWithProviders, testUser } from "./utils";
import { authApi } from "../api/services";

vi.mock("../api/services", async (orig) => {
  const mod = await orig();
  return { ...mod, authApi: { ...mod.authApi, login: vi.fn(), register: vi.fn() } };
});
vi.mock("react-hot-toast", () => ({ default: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }), toast: { error: vi.fn() } }));

const loginApp = (
  <Routes><Route path="/login" element={<Login />} /><Route path="/" element={<p>HOME</p>} /><Route path="/register" element={<Register />} /><Route path="/profile/edit" element={<p>EDIT PROFILE</p>} /></Routes>
);

describe("Login form", () => {
  beforeEach(() => vi.clearAllMocks());

  test("validates empty and malformed input without calling the API", async () => {
    const user = userEvent.setup();
    renderWithProviders(loginApp, { route: "/login" });
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(screen.getByText("Enter a valid email address")).toBeInTheDocument();
    expect(screen.getByText("Enter your password")).toBeInTheDocument();
    expect(authApi.login).not.toHaveBeenCalled();
  });

  test("successful login stores user and navigates home", async () => {
    authApi.login.mockResolvedValue({ user: testUser });
    const user = userEvent.setup();
    const { store } = renderWithProviders(loginApp, { route: "/login" });
    await user.type(screen.getByLabelText("Email"), "ada@x.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() => expect(screen.getByText("HOME")).toBeInTheDocument());
    expect(authApi.login).toHaveBeenCalledWith({ email: "ada@x.com", password: "password123" });
    expect(store.getState().auth.user.firstName).toBe("Ada");
  });

  test("shows server error message on failed login", async () => {
    authApi.login.mockRejectedValue({ response: { status: 401, data: { message: "Invalid email or password" } } });
    const user = userEvent.setup();
    renderWithProviders(loginApp, { route: "/login" });
    await user.type(screen.getByLabelText("Email"), "ada@x.com");
    await user.type(screen.getByLabelText("Password"), "wrongpass1");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
  });

  test("shows friendly message when the server is unreachable", async () => {
    authApi.login.mockRejectedValue({ code: "ERR_NETWORK", message: "Network Error" });
    const user = userEvent.setup();
    renderWithProviders(loginApp, { route: "/login" });
    await user.type(screen.getByLabelText("Email"), "ada@x.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText(/Cannot reach the server/)).toBeInTheDocument();
  });
});

describe("Register form", () => {
  beforeEach(() => vi.clearAllMocks());
  test("validateRegister rules", () => {
    const ok = { firstName: "A", lastName: "B", email: "a@b.co", password: "password1", confirm: "password1" };
    expect(validateRegister(ok)).toEqual({});
    expect(validateRegister({ ...ok, email: "bad" }).email).toBeTruthy();
    expect(validateRegister({ ...ok, password: "short", confirm: "short" }).password).toBeTruthy();
    expect(validateRegister({ ...ok, confirm: "other" }).confirm).toBe("Passwords do not match");
    expect(validateRegister({ ...ok, firstName: " " }).firstName).toBeTruthy();
  });

  test("submits role + fields (without confirm) and routes to profile edit", async () => {
    authApi.register.mockResolvedValue({ user: testUser });
    const user = userEvent.setup();
    renderWithProviders(loginApp, { route: "/register" });
    await user.type(screen.getByLabelText("First name"), "Ada");
    await user.type(screen.getByLabelText("Last name"), "Lovelace");
    await user.type(screen.getByLabelText("Email"), "ada@x.com");
    await user.type(screen.getByLabelText("Password (8+ characters)"), "password123");
    await user.type(screen.getByLabelText("Confirm password"), "password123");
    await user.click(screen.getByLabelText(/Recruiter/));
    await user.click(screen.getByRole("button", { name: /Agree & join/ }));
    await waitFor(() => expect(screen.getByText("EDIT PROFILE")).toBeInTheDocument());
    expect(authApi.register).toHaveBeenCalledWith({ firstName: "Ada", lastName: "Lovelace", email: "ada@x.com", password: "password123", role: "recruiter" });
  });

  test("renders per-field errors returned by the API validator", async () => {
    authApi.register.mockRejectedValue({ response: { status: 400, data: { message: "Validation failed", details: [{ field: "email", message: "Please provide a valid email" }] } } });
    const user = userEvent.setup();
    renderWithProviders(loginApp, { route: "/register" });
    await user.type(screen.getByLabelText("First name"), "Ada");
    await user.type(screen.getByLabelText("Last name"), "L");
    await user.type(screen.getByLabelText("Email"), "ada@x.com");
    await user.type(screen.getByLabelText("Password (8+ characters)"), "password123");
    await user.type(screen.getByLabelText("Confirm password"), "password123");
    await user.click(screen.getByRole("button", { name: /Agree & join/ }));
    expect(await screen.findByText("Please provide a valid email")).toBeInTheDocument();
  });
});
