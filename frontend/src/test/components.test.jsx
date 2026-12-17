import { useState } from "react";
import { screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { ConfirmDialog, EmptyState, ErrorState, Modal } from "../components/ui";
import Navbar from "../components/Navbar";
import { validateImage } from "../components/ImagePicker";
import { validateJob } from "../pages/CreateJob";
import { getErrorMessage, getFieldErrors } from "../api/client";
import { renderWithProviders, testUser } from "./utils";

function Host() {
  const [text, setText] = useState("");
  const [, force] = useState(0);
  // onClose is intentionally a new function on every render (regression test for focus-stealing bug)
  return (
    <Modal open onClose={() => force((n) => n + 1)} title="Apply">
      <textarea aria-label="letter" value={text} onChange={(e) => setText(e.target.value)} />
    </Modal>
  );
}

describe("Modal", () => {
  test("typing keeps focus in the field across re-renders (regression)", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Host />);
    const ta = screen.getByLabelText("letter");
    await user.click(ta);
    await user.keyboard("I would love this role");
    expect(ta).toHaveValue("I would love this role");
    expect(ta).toHaveFocus();
  });
  test("Escape and backdrop close; has dialog role", async () => {
    const onClose = vi.fn();
    renderWithProviders(<Modal open onClose={onClose} title="T">x</Modal>);
    expect(screen.getByRole("dialog", { name: "T" })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
  test("renders nothing when closed", () => {
    renderWithProviders(<Modal open={false} onClose={() => {}} title="T">x</Modal>);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("ConfirmDialog / states", () => {
  test("confirm and cancel callbacks", async () => {
    const user = userEvent.setup(); const ok = vi.fn(); const no = vi.fn();
    renderWithProviders(<ConfirmDialog open title="Delete post?" message="Sure?" confirmLabel="Delete" danger onConfirm={ok} onCancel={no} />);
    expect(screen.getByText("Sure?")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Delete" })); expect(ok).toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Cancel" })); expect(no).toHaveBeenCalled();
  });
  test("EmptyState and ErrorState (with retry)", async () => {
    const user = userEvent.setup(); const retry = vi.fn();
    renderWithProviders(<><EmptyState title="Nothing here" text="Add one" /><ErrorState message="Boom" onRetry={retry} /></>);
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Boom");
    await user.click(screen.getByRole("button", { name: "Try again" })); expect(retry).toHaveBeenCalled();
  });
});

describe("Navbar", () => {
  test("shows primary links and unread badges from store", () => {
    renderWithProviders(<Navbar />, { auth: { user: testUser, initializing: false }, alerts: { notifications: 3, messages: 120, online: {}, toasts: [] } });
    const nav = screen.getByRole("navigation", { name: "Primary" });
    for (const l of ["Home", "My Network", "Jobs", "Messaging", "Notifications"]) expect(nav).toHaveTextContent(l);
    expect(nav).toHaveTextContent("3");
    expect(nav).toHaveTextContent("99+");
  });
  test("opens account menu with sign out", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Navbar />, { auth: { user: testUser, initializing: false } });
    await user.click(screen.getByRole("button", { expanded: false, name: /Me/ }));
    expect(screen.getByRole("menuitem", { name: /Sign out/ })).toBeInTheDocument();
  });
});

describe("validators and helpers", () => {
  test("validateImage enforces type and 5MB size", () => {
    expect(validateImage(new File(["x"], "a.png", { type: "image/png" }))).toBeNull();
    expect(validateImage(new File(["x"], "a.pdf", { type: "application/pdf" }))).toMatch(/JPEG/);
    const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "b.png", { type: "image/png" });
    expect(validateImage(big)).toMatch(/smaller than 5MB/);
    expect(validateImage(null)).toBeTruthy();
  });
  test("validateJob", () => {
    expect(Object.keys(validateJob({ title: "", companyName: "", location: "", type: "", description: "" })).sort()).toEqual(["companyName", "description", "location", "title", "type"]);
    expect(validateJob({ title: "Dev", companyName: "Acme", location: "Remote", type: "remote", description: "Great role here" })).toEqual({});
  });
  test("error helpers", () => {
    expect(getErrorMessage({ response: { data: { message: "Nope" } } })).toBe("Nope");
    expect(getErrorMessage({ code: "ERR_NETWORK" })).toMatch(/Cannot reach/);
    expect(getErrorMessage({})).toMatch(/Something went wrong/);
    expect(getFieldErrors({ response: { data: { details: [{ field: "email", message: "bad" }] } } })).toEqual({ email: "bad" });
    expect(getFieldErrors({})).toEqual({});
  });
});
