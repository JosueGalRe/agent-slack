import { describe, expect, test } from "bun:test";
import { parseSlackCurlCommand } from "../src/auth/curl.ts";
import { browserCookieHeader } from "../src/slack/client.ts";

describe("parseSlackCurlCommand", () => {
  test("parses the legacy `curl 'url'` form with only the d cookie", () => {
    const parsed = parseSlackCurlCommand(
      `curl 'https://acme.slack.com/api/conversations.history' -H 'cookie: d=xoxd-abc%2Fdef' --data-raw 'token=xoxc-111-222'`,
    );
    expect(parsed).toEqual({
      workspace_url: "https://acme.slack.com",
      xoxc_token: "xoxc-111-222",
      xoxd_cookie: "xoxd-abc/def",
    });
  });

  test("parses Chrome's `--url` form on an Enterprise Grid host and keeps the other cookies", () => {
    const parsed = parseSlackCurlCommand(
      [
        `curl --url 'https://grid-acme.enterprise.slack.com/api/visits.list?_x_id=abc' \\`,
        `  -H 'origin: https://app.slack.com' \\`,
        `  -b 'b=bbb; d=xoxd-abc%2Fdef; d-s=1700000000; ec=enc-ec; lc=1700000001' \\`,
        `  --data-raw $'------WebKitFormBoundary\\r\\nContent-Disposition: form-data; name="token"\\r\\n\\r\\nxoxc-333-444\\r\\n'`,
      ].join("\n"),
    );
    expect(parsed).toEqual({
      workspace_url: "https://grid-acme.enterprise.slack.com",
      xoxc_token: "xoxc-333-444",
      xoxd_cookie: "xoxd-abc/def",
      extra_cookies: "b=bbb; d-s=1700000000; ec=enc-ec; lc=1700000001",
    });
  });
});

describe("browserCookieHeader", () => {
  test("sends d alone when there are no extra cookies", () => {
    expect(
      browserCookieHeader({ auth_type: "browser", xoxc_token: "xoxc-1", xoxd_cookie: "xoxd-a/b" }),
    ).toBe("d=xoxd-a%2Fb");
  });

  test("appends extra cookies after d", () => {
    expect(
      browserCookieHeader({
        auth_type: "browser",
        xoxc_token: "xoxc-1",
        xoxd_cookie: "xoxd-a/b",
        extra_cookies: "d-s=1; ec=x",
      }),
    ).toBe("d=xoxd-a%2Fb; d-s=1; ec=x");
  });
});
