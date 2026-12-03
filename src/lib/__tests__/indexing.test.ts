import { describe, expect, it } from "vitest";
import { INDEX, NO_INDEX, pageRobots, robotsRules } from "../indexing";

describe("pageRobots", () => {
  it("never lets a self-hosted page into an index", () => {
    expect(pageRobots("home", { isPublic: false, hasQuery: false })).toEqual(NO_INDEX);
    expect(pageRobots("demo", { isPublic: false, hasQuery: false })).toEqual(NO_INDEX);
  });

  it("indexes the public start page and demo", () => {
    expect(pageRobots("home", { isPublic: true, hasQuery: false })).toEqual(INDEX);
    expect(pageRobots("demo", { isPublic: true, hasQuery: false })).toEqual(INDEX);
  });

  it("keeps a run address on the start page out of the index", () => {
    expect(pageRobots("home", { isPublic: true, hasQuery: true })).toEqual(NO_INDEX);
  });
});

describe("robotsRules", () => {
  it("disallows everything on a self-hosted instance", () => {
    expect(robotsRules(false)).toEqual({ userAgent: "*", disallow: ["/"] });
  });

  it("allows only the start page and the demo on a public instance", () => {
    const rules = robotsRules(true);
    expect(rules.allow).toEqual(["/$", "/demo$"]);
    expect(rules.disallow).toEqual(["/"]);
  });
});
