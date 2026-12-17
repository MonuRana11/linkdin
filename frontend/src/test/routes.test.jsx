import { Route, Routes } from "react-router-dom";
import { screen } from "@testing-library/react";
import { ProtectedRoute, GuestRoute, RecruiterRoute } from "../components/ProtectedRoute";
import { renderWithProviders, testUser } from "./utils";

const tree = (
  <Routes>
    <Route element={<GuestRoute />}><Route path="/login" element={<p>login page</p>} /></Route>
    <Route element={<ProtectedRoute />}>
      <Route path="/" element={<p>home page</p>} />
      <Route element={<RecruiterRoute />}><Route path="/jobs/new" element={<p>create job</p>} /></Route>
      <Route path="/jobs" element={<p>jobs list</p>} />
    </Route>
  </Routes>
);

describe("route guards", () => {
  test("anonymous user is redirected from protected route to login", () => {
    renderWithProviders(tree, { route: "/" });
    expect(screen.getByText("login page")).toBeInTheDocument();
  });
  test("shows spinner while session is being restored (no flash of login)", () => {
    renderWithProviders(tree, { route: "/", auth: { user: null, initializing: true, serverError: null } });
    expect(screen.queryByText("login page")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Loading")).toBeInTheDocument();
  });
  test("authenticated user sees protected page and is bounced away from /login", () => {
    renderWithProviders(tree, { route: "/", auth: { user: testUser, initializing: false } });
    expect(screen.getByText("home page")).toBeInTheDocument();
    renderWithProviders(tree, { route: "/login", auth: { user: testUser, initializing: false } });
    expect(screen.getAllByText("home page").length).toBeGreaterThan(0);
  });
  test("non-recruiter cannot reach recruiter-only route", () => {
    renderWithProviders(tree, { route: "/jobs/new", auth: { user: testUser, initializing: false } });
    expect(screen.getByText("jobs list")).toBeInTheDocument();
    expect(screen.queryByText("create job")).not.toBeInTheDocument();
  });
  test("recruiter can reach it", () => {
    renderWithProviders(tree, { route: "/jobs/new", auth: { user: { ...testUser, role: "recruiter" }, initializing: false } });
    expect(screen.getByText("create job")).toBeInTheDocument();
  });
});
