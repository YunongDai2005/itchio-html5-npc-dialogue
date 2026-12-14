import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const read = file => readFileSync(new URL(file, import.meta.url), "utf8");
const html = read("index.html");
const docs = read("README.md");
const clean = 'const TASK_ID = "";';
const fixture = "fixture-ferry-task";
const embed = "https://html-classic.itch.zone/html/123/index.html";
const file = "file:///index.html";
const violin = "I'm hiding a stolen violin.";
const owl = "I'm returning an owl to its nest.";

test("starter has one inline script, no external assets and an empty task", () => {
  assert.equal([...html.matchAll(/<script\b/gi)].length, 1);
  assert.match(html, /<script>\s*const TASK_ID = "";/);
  assert.doesNotMatch(html, /\bsrc(?:set)?=|<link[^>]+href="(?!data:)|@import\b|url\(\s*['"]?https?:/i);
  assert.match(html, /<input id="reason" type="text" maxlength="140"/);
  assert.ok(html.includes(read("LICENSE").trim()));
  assert.ok(docs.includes(html.match(/  (npx --yes create-4o2@latest .*)/)[1]));
  assert.match(html, /<details id="setup">\s*<summary>Make your own scene/);
  const repo = html.match(/href="(https:\/\/github.com\/[^/"]+\/itchio-html5-npc-dialogue)"/)[1];
  assert.ok(docs.includes(repo));
  assert.doesNotMatch(html, /4o2-skill\/tree/);
});

test("no credential literals, personal bylines, private paths or author names outside the repo URL", () => {
  const owner = html.match(/github\.com\/([^/]+)\//)[1];
  const publicFiles = [html, docs, read("test.mjs"), read("LICENSE")].join("\n")
    .replaceAll("https://github.com/" + owner + "/", "");
  assert.ok(!publicFiles.toLowerCase().includes(owner.replace(/\d+$/, "").toLowerCase()));
  assert.doesNotMatch(publicFiles, /(?:\/Users\/|\/home\/|[\w.+-]+@[\w.-]+\.\w+|(?:author|created by|written by)\s*:?\s+[A-Z][a-z]+ [A-Z][a-z]+)/);
  assert.doesNotMatch(publicFiles, /(?:sk-|gh[pousr]_|github_pat_|Bearer\s+)[\w.-]{12,}|-----BEGIN [\w ]*PRIVATE KEY/i);
  assert.doesNotMatch(publicFiles, /(?:api[_-]?key|owner[_-]?token|run[_-]?key|password|authorization)["']?\s*[:=]\s*["'][^"']+["']/i);
});

// Exercise the inline script with a small DOM, a controllable clock and no real network.
function mount({ url = file, page = html, configured = false, online = true, sdk, clipboard, load } = {}) {
  if (configured) page = page.replace(clean, 'const TASK_ID = "' + fixture + '";');
  const source = page.match(/<script>([\s\S]*?)<\/script>/)[1];
  const nodes = {};
  const requests = [];
  const downloads = [];
  const timers = new Map();
  let clock = 0;
  function blocked() {
    requests.push("unexpected request");
    throw new Error("offline");
  }
  for (const [, tag, id, text] of page.matchAll(/<([^>]*\bid="([^"]+)"[^>]*)>([^<]*)/g)) {
    nodes[id] = {
      textContent: text, hidden: /\bhidden\b/.test(tag), value: "", checked: false,
      setAttribute(key, value) { this[key] = value; },
      focus() { this.focused = true; }, select() { this.selected = true; },
    };
  }
  const browser = {
    location: new URL(url), performance: { now: () => clock }, AbortController, Blob,
    O4O2: sdk, navigator: { clipboard, onLine: online, sendBeacon: blocked },
    fetch: blocked, XMLHttpRequest: blocked, WebSocket: blocked, Image: blocked,
    addEventListener() {},
    setTimeout(callback, ms) { timers.set(callback, ms); return callback; },
    clearTimeout(id) { timers.delete(id); },
    URL: { createObjectURL: blob => blob, revokeObjectURL() {} },
    document: {
      documentElement: { outerHTML: page.slice(page.indexOf("<html")) },
      getElementById: id => nodes[id],
      createElement(kind) {
        if (kind === "script") return { remove() {} };
        if (kind === "a") return { click() { downloads.push(this); }, remove() {} };
        blocked();
      },
      head: { append(script) {
        requests.push(script.src);
        if (load) load(browser, script);
        else script.onerror();
      } },
      body: { append() {} },
    },
  };
  browser.window = browser;
  runInNewContext(source, browser, { filename: "index.html" });
  return { nodes, requests, downloads, timers, async click(id, delay = 600) {
    assert.ok(!nodes[id].hidden && !nodes[id].disabled, id);
    clock += delay;
    await nodes[id].onclick();
  }, async type(value, delay) {
    nodes.reason.value = value;
    await this.click("tell", delay);
  } };
}

async function finish(game, fare = "first", question = "first") {
  const { nodes, click } = game;
  const paid = fare === "first";
  const balance = paid ? "0 coins" : "1 coin";
  assert.equal(nodes.state.textContent, "Near bank · 1 coin");
  assert.equal(nodes.boat.transform, "translate(92 87)");
  assert.ok(!nodes.fare.hidden && nodes.answer.hidden);
  await click(fare);
  assert.equal(nodes.state.textContent, "Midriver · " + balance);
  assert.match(nodes.line.textContent, paid ? /mitten/ : /verse twice/);
  assert.equal(nodes.boat.transform, "translate(249 87)");
  assert.ok(nodes.said.hidden && nodes.fare.hidden);
  await click(question);
  assert.equal(nodes.state.textContent, "Far bank · " + balance);
  assert.match(nodes.line.textContent, question === "first" ? /brother/ : /First loaf/);
  assert.equal(nodes.boat.transform, "translate(416 87)");
  assert.ok(nodes.first.hidden && nodes.second.hidden && nodes.setup.open && !nodes.again.hidden);
}

for (const url of [file, "http://localhost:8000/", "http://127.0.0.1/", "http://[::1]/", embed]) {
  test("blank starter, quick answers, custom text and all routes without network at " + url, async () => {
    const game = mount({ url });
    const { nodes, click } = game;
    for (const fare of ["first", "second"]) {
      for (const question of ["first", "second"]) {
        assert.ok(!nodes.answer.hidden && nodes.first.hidden);
        if (fare === "first") {
          await click(question === "first" ? "dog" : "wedding");
          assert.match(nodes.line.textContent, question === "first" ? /fish steps/ : /sexton/);
        } else {
          await game.type(violin, 0);
          assert.match(nodes.said.textContent, /violin/);
          assert.match(nodes.line.textContent, /wet boards/);
        }
        assert.equal(nodes.source.textContent, "Written fallback");
        await finish(game, fare, question);
        await click("again");
        assert.ok(!nodes.setup.open && !nodes.reason.value && !nodes.source.textContent);
      }
    }
    assert.deepEqual(game.requests, []);
  });
}

test("the configured SDK answers two specific reasons and never controls the crossing", async () => {
  const calls = [];
  const ids = [];
  const game = mount({ configured: true, url: embed, load(browser, script) {
    browser.O4O2 = { connect(id) {
      ids.push(id);
      return { run(cue, opts) {
        calls.push({ cue, opts });
        return { outputText: cue.includes("violin") ? "Keep the strings dry." : "Let the owl steer.", coins: 23, turn: 8 };
      } };
    } };
    script.onload();
  } });
  for (const [i, reason, line] of [[0, violin, "Keep the strings dry."], [1, owl, "Let the owl steer."]]) {
    await game.type(reason);
    assert.equal(game.nodes.line.textContent, line);
    assert.equal(game.nodes.source.textContent, "Live AI");
    assert.ok(calls[i].cue.includes(reason));
    assert.match(calls[i].cue, /Nell/);
    assert.equal(calls[i].opts.autoAuthorize, false);
    await finish(game);
    await game.click("again");
  }
  assert.equal(calls.length, 2);
  assert.deepEqual(ids, [fixture]);
  assert.deepEqual(game.requests, ["https://4o2.org/v1/4o2.js"]);
});

test("blank previews can ask directly and distinguish local replies from live text", async () => {
  const calls = [];
  const game = mount({ sdk: { ask(prompt, cue) {
    calls.push([prompt, cue]);
    return calls.length === 1 ? { source: "local-browser-ai", outputText: "He's down by the slips." } : "Keep the bow dry.";
  } } });
  await game.click("dog");
  assert.match(calls[0][0], /Nell/);
  assert.ok(calls[0][1].includes(game.nodes.dog.textContent));
  assert.equal(game.nodes.source.textContent, "Local AI");
  await finish(game);
  await game.click("again");
  await game.type(violin);
  assert.equal(game.nodes.source.textContent, "Live AI");
  assert.equal(game.nodes.line.textContent, "Keep the bow dry.");
  assert.deepEqual(game.requests, []);
});

test("offline browser and offline switch bypass both SDK paths", async () => {
  for (const configured of [true, false]) {
    for (const online of [true, false]) {
      let calls = 0;
      const game = mount({ configured, online, sdk: { ask() { calls++; }, connect() { calls++; } } });
      game.nodes.offline.checked = online;
      game.nodes.offline.onchange();
      await game.type(owl);
      assert.equal(calls, 0);
      assert.equal(game.nodes.source.textContent, "Written fallback");
      assert.deepEqual(game.requests, []);
      await finish(game, "second", "second");
    }
  }
});

test("a blocked SDK still lets the passenger cross", async () => {
  const game = mount({ configured: true, url: embed });
  await game.click("wedding");
  assert.equal(game.requests.length, 1);
  assert.equal(game.nodes.source.textContent, "Written fallback");
  await finish(game);
});

test("a stalled SDK cannot start a late request after the switch is checked", async () => {
  let lateLoad, calls = 0;
  const game = mount({ configured: true, load(browser, script) {
    lateLoad = () => {
      browser.O4O2 = { connect() { calls++; } };
      script.onload();
    };
  } });
  const pending = game.type(owl);
  game.nodes.offline.checked = true;
  game.nodes.offline.onchange();
  await pending;
  lateLoad();
  await finish(game);
  assert.equal(calls, 0);
});

test("only the first 140 characters of a reason are shown and sent as dialogue", async () => {
  let sent;
  const game = mount({ sdk: { ask(prompt, cue) { sent = cue; return "Mind the tide."; } } });
  const reason = 'A "message" in a bottle. '.padEnd(140, "x");
  await game.type(reason + "discard this");
  assert.ok(sent.endsWith(JSON.stringify(reason)));
  assert.equal(game.nodes.said.textContent, "You · “" + reason + "”");
  await finish(game);
});

test("blank input, duplicate answers, overlapping moves and rapid replay cannot skip a turn", async () => {
  let resolve, calls = 0;
  const game = mount({ sdk: { ask() { calls++; return new Promise(done => { resolve = done; }); } } });
  const { nodes, click } = game;
  await game.type("   ");
  assert.equal(calls, 0);
  assert.ok(nodes.reason.focused && !nodes.error.hidden && nodes.first.hidden);
  const pending = game.type(violin);
  assert.ok(nodes.tell.disabled && nodes.dog.disabled && nodes.reason.disabled);
  await nodes.tell.onclick();
  await nodes.dog.onclick();
  nodes.first.onclick();
  nodes.again.onclick();
  assert.equal(calls, 1);
  assert.equal(nodes.state.textContent, "Near bank · 1 coin");
  resolve({ outputText: "Keep the strings dry." });
  await pending;
  await click("first", 10);
  assert.equal(nodes.state.textContent, "Near bank · 1 coin");
  await click("first");
  await click("second", 10);
  assert.equal(nodes.state.textContent, "Midriver · 0 coins");
  await click("second");
  await click("again", 20);
  assert.equal(nodes.state.textContent, "Far bank · 0 coins");
  await click("again");
  assert.equal(nodes.state.textContent, "Near bank · 1 coin");
  assert.equal(game.timers.size, 0);
});

for (const action of ["timeout", "switch"]) {
  test(action + " releases a stuck call and ignores late replies", async () => {
    let resolve, signal;
    const game = mount({ sdk: { ask(prompt, cue, opts) {
      signal = opts.signal;
      return new Promise(done => { resolve = done; });
    } } });
    const pending = game.click("dog");
    if (action === "timeout") {
      const [timer, ms] = [...game.timers][0];
      assert.ok(ms > 0 && ms <= 15000);
      timer();
    } else {
      game.nodes.offline.checked = true;
      game.nodes.offline.onchange();
    }
    await pending;
    assert.ok(signal.aborted);
    assert.equal(game.nodes.source.textContent, "Written fallback");
    await finish(game);
    resolve({ outputText: "Too late." });
    await new Promise(done => setImmediate(done));
    assert.match(game.nodes.line.textContent, /brother/);
    assert.equal(game.timers.size, 0);
  });
}

for (const status of [429, 503]) {
  test("HTTP " + status + " uses a written reason and preserves both fares", async () => {
    const game = mount({ configured: true, sdk: { connect: () => ({
      run() { throw Object.assign(new Error("busy"), { status }); },
    }) } });
    for (const fare of ["first", "second"]) {
      await game.click("wedding");
      assert.equal(game.nodes.source.textContent, "Written fallback");
      assert.match(game.nodes.line.textContent, /sexton/);
      await finish(game, fare);
      await game.click("again");
    }
  });
}

test("neutral, invalid and malformed responses never become Nell’s reply", async () => {
  for (const result of [null, {}, "unexpected string", { neutralFallback: true, outputText: "Wait." },
    { status: 503, outputText: "Busy." }, { busy: true, outputText: "Wait." },
    { error: "unavailable", outputText: "Unavailable." },
    ...[false, 5, {}, [], "", "  ", "A".repeat(121), "Hi\nthere", "<em>yes</em>", '{"coins":2}',
      "One. Two. Three.", "12345"].map(outputText => ({ outputText }))]) {
    const game = mount({ configured: true, sdk: { connect: () => ({ run: () => result }) } });
    await game.type(violin);
    assert.equal(game.nodes.source.textContent, "Written fallback");
    assert.match(game.nodes.line.textContent, /wet boards/);
    await finish(game);
  }
});

test("clean download from a configured ending strips the ID, SDK and player data and replays", async () => {
  const game = mount({ url: embed, configured: true, sdk: { connect: () => ({
    run: () => ({ outputText: "Keep it dry." }),
  }) } });
  await game.type(violin);
  await finish(game);
  await game.click("download");
  const [link] = game.downloads;
  assert.equal(link.download, "index.html");
  const page = await link.href.text();
  assert.ok(!page.includes(fixture) && !page.includes(violin) && !page.includes("Keep it dry."));
  assert.ok(page.includes(clean));
  const copy = mount({ page });
  await copy.click("dog");
  await finish(copy, "second");
  assert.deepEqual(copy.requests, []);
});

test("remix prompt copies without the demo ID and stays selectable in a restricted frame", async () => {
  const writes = [];
  const game = mount({ configured: true, clipboard: { writeText: text => writes.push(text) } });
  await game.click("copy");
  assert.equal(writes.length, 1);
  for (const item of ["index.html", "turns", "game code", "TASK_ID empty", "0 coins", "1 coin",
    "npx --yes create-4o2@latest", "O4O2.ask", "offline", "itch.io ZIP"]) assert.ok(writes[0].includes(item), item);
  assert.ok(!writes[0].includes(fixture) && game.nodes.prompt.hidden);
  const denied = mount({ url: embed, clipboard: { writeText() { throw new Error("denied"); } } });
  await denied.click("copy");
  assert.equal(denied.nodes.prompt.value, writes[0]);
  assert.ok(!denied.nodes.prompt.hidden && denied.nodes.prompt.selected);
  assert.deepEqual([...game.requests, ...denied.requests], []);
});
