import { test, expect } from "@playwright/test";
import { httpsRedirectUrl } from "../src/lib/https";

const base = { host: "cineverse.example", pathname: "/login", search: "?next=%2Fbrowse", production: true };

test.describe("forcing https", () => {
  test("a request a proxy says was plain http is sent to the same address over https", () => {
    expect(httpsRedirectUrl({ ...base, forwardedProto: "http" })).toBe("https://cineverse.example/login?next=%2Fbrowse");
    expect(httpsRedirectUrl({ ...base, forwardedProto: "HTTP" })).toBe("https://cineverse.example/login?next=%2Fbrowse");
    expect(httpsRedirectUrl({ ...base, forwardedProto: "http, https" })).toBe("https://cineverse.example/login?next=%2Fbrowse");
    expect(httpsRedirectUrl({ ...base, forwardedProto: " http ", pathname: "/", search: "" })).toBe("https://cineverse.example/");
  });

  test("https requests, direct connections and local development are left alone", () => {
    expect(httpsRedirectUrl({ ...base, forwardedProto: "https" })).toBeNull();
    expect(httpsRedirectUrl({ ...base, forwardedProto: "https, http" })).toBeNull(); // the client's own hop was https
    expect(httpsRedirectUrl({ ...base, forwardedProto: null })).toBeNull(); // e.g. next start on localhost
    expect(httpsRedirectUrl({ ...base, forwardedProto: "http", production: false })).toBeNull();
    expect(httpsRedirectUrl({ ...base, forwardedProto: "http", host: null })).toBeNull();
    // Local addresses have no certificate to redirect to (CI runs a production build on localhost).
    for (const host of ["localhost:3000", "localhost", "127.0.0.1:3000", "[::1]:3000", "app.localhost:3000"]) {
      expect(httpsRedirectUrl({ ...base, forwardedProto: "http", host }), host).toBeNull();
    }
  });

  test("the response headers tell browsers to stay on https", async ({ request }) => {
    const res = await request.get("/login");
    expect(res.headers()["strict-transport-security"]).toMatch(/max-age=(\d{8,})/);
    expect(res.headers()["strict-transport-security"]).toContain("includeSubDomains");
    expect(res.headers()["content-security-policy"]).toContain("form-action 'self'");
  });
});
