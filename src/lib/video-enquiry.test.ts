import test from "node:test";
import assert from "node:assert/strict";
import { videoLeadFields } from "./video-enquiry";

test("a video enquiry names the clip and its products", () => {
  const f = videoLeadFields({ title: "Aqua Splash", url: "https://x/v.mp4" }, ["Levels Aqua"], "  Is this in stock? ");
  assert.equal(f.interest, "Video: Aqua Splash");
  assert.equal(f.source, "home-video");
  assert.equal(f.message, 'Is this in stock?\nAbout the video "Aqua Splash": https://x/v.mp4\nProducts in it: Levels Aqua');
});

test("no message or products, and long values are capped", () => {
  const f = videoLeadFields({ title: "T".repeat(300), url: "u" }, [], undefined);
  assert.equal(f.interest.length, 100);
  assert.ok(!f.message.includes("Products"));
  assert.ok(f.message.startsWith("About the video"));
});
