import { fullName, initials, timeAgo, dateLabel } from "../utils/format";

describe("format utils", () => {
  test("fullName / initials", () => {
    expect(fullName({ firstName: "Ada", lastName: "Lovelace" })).toBe("Ada Lovelace");
    expect(fullName(null)).toBe("");
    expect(initials({ firstName: "ada", lastName: "lovelace" })).toBe("AL");
    expect(initials(undefined)).toBe("?");
  });
  test("timeAgo", () => {
    expect(timeAgo(new Date())).toBe("just now");
    expect(timeAgo(new Date(Date.now() - 5 * 60 * 1000))).toBe("5m");
    expect(timeAgo(new Date(Date.now() - 3 * 3600 * 1000))).toBe("3h");
    expect(timeAgo(new Date(Date.now() - 2 * 86400 * 1000))).toBe("2d");
    expect(timeAgo(null)).toBe("");
  });
  test("dateLabel", () => {
    expect(dateLabel(new Date())).toBe("Today");
    expect(dateLabel(new Date(Date.now() - 86400000))).toBe("Yesterday");
  });
});
