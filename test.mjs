import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
assert.equal(scripts.length, 1);
assert.equal(scripts[0][1], "");
const source = scripts[0][2];
const stripped = html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
const visible = stripped.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

function checkInstructions(text) {
  for (const item of ["index.html", "turns", "game code", "TASK_ID empty", "test offline",
    "Pay one coin", "sing a lullaby", "light", "bell", "0 coins", "1 coin", "no network requests",
    "independent browser task", "npx --yes create-4o2@latest --where browser", "--task", "--json",
    "Set TASK_ID to your own public taskId", "Never share private management credentials",
    "owner tokens", "Run Keys", "offline fallback"]) assert.ok(text.includes(item), item);
}

test("the clean template has an empty ID, inline assets and readable remix steps", () => {
  assert.match(source, /^\s*const TASK_ID = "";/);
  assert.doesNotMatch(stripped, /\bsrc(?:set)?=|<link[^>]+href="(?!data:)/i);
  assert.doesNotMatch(html, /@import\b|url\(\s*['"]?https?:/i);
  assert.match(stripped, /<section id="setup"[^>]*>/);
  assert.doesNotMatch(stripped, /<(section|p|code|button)[^>]*id="(setup|story|check|live|command|safety|copy)"[^>]*\bhidden/i);
  const comment = html.match(/^<!doctype html>\s*<!--([\s\S]*?)-->/i)[1];
  const command = stripped.match(/<code id="command">([^<]+)<\/code>/)[1];
  assert.match(comment, /AI coding agents/);
  assert.ok(comment.includes(command));
  assert.ok(readFileSync(new URL("./README.md", import.meta.url), "utf8").includes(command));
  assert.ok(visible.includes("Copy AI Remix Prompt"));
  checkInstructions(visible);
});

// Run the page's inline code with a tiny DOM. Record attempts even if the
// game catches a network error and successfully falls back to a written line.
function mount(url, clipboard) {
  const nodes = {};
  const requests = [];
  function blocked() {
    requests.push("network attempt");
    throw new Error("offline");
  }
  for (const [, tag, id, text] of stripped.matchAll(/<([^>]*\bid="([^"]+)"[^>]*)>([^<]*)/g)) {
    nodes[id] = {
      textContent: text, hidden: /\bhidden\b/.test(tag),
      setAttribute(key, value) { this[key] = value; },
      focus() {}, select() { this.selected = true; },
    };
  }
  let clock = 0;
  const browser = {
    location: new URL(url), performance: { now: () => clock }, AbortSignal,
    navigator: { clipboard, sendBeacon: blocked }, fetch: blocked, XMLHttpRequest: blocked,
    WebSocket: blocked, Image: blocked,
    document: { getElementById: id => nodes[id], createElement: blocked, head: { append: blocked } },
  };
  browser.window = browser;
  runInNewContext(source, browser, { filename: "index.html" });
  return { nodes, requests, async click(id) {
    assert.ok(!nodes[id].hidden && !nodes[id].disabled, id);
    clock += 600;
    await nodes[id].onclick();
  } };
}

for (const url of ["file:///index.html", "http://localhost:8000/", "http://127.0.0.1/",
  "http://[::1]/", "https://html-classic.itch.zone/html/123/index.html"]) {
  test("both fares and both landing questions work offline at " + url, async () => {
    const { nodes, click, requests } = mount(url);
    for (const [fare, balance, reply] of [["first", "0 coins", /mitten/], ["second", "1 coin", /verse twice/]]) {
      for (const [question, answer] of [["first", /brother/], ["second", /First loaf/]]) {
        assert.equal(nodes.state.textContent, "Near bank · 1 coin");
        await click(fare);
        assert.equal(nodes.state.textContent, "Midriver · " + balance);
        assert.match(nodes.line.textContent, reply);
        await click(question);
        assert.equal(nodes.state.textContent, "Far bank · " + balance);
        assert.match(nodes.line.textContent, answer);
        assert.ok(nodes.first.hidden && nodes.second.hidden);
        await click("again");
      }
    }
    assert.deepEqual(requests, []);
  });
}

test("one click copies the full prompt and a denied clipboard leaves it selected", async () => {
  const writes = [];
  const game = mount("file:///index.html", { writeText: text => writes.push(text) });
  assert.deepEqual(writes, []);
  await game.click("copy");
  assert.equal(writes.length, 1);
  checkInstructions(writes[0]);
  assert.ok(writes[0].includes(game.nodes.command.textContent));
  assert.ok(game.nodes.prompt.hidden);
  const embed = mount("https://html-classic.itch.zone/", { writeText() { throw new Error("denied"); } });
  await embed.click("copy");
  assert.equal(embed.nodes.prompt.value, writes[0]);
  assert.ok(!embed.nodes.prompt.hidden && embed.nodes.prompt.selected);
  assert.deepEqual([...game.requests, ...embed.requests], []);
});
