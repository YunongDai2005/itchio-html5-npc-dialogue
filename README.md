# The last ferry · NPC dialogue for itch.io HTML5

Open [index.html](index.html) in a browser. Nell takes a coin or a lullaby for the crossing. Ask her about the light or the bell on the far bank. All the art, choices and written dialogue live in this one file. No build, backend, player API key or connection is required to play.

## Verify the offline game

Keep `const TASK_ID = "";` unchanged. Even on localhost the game makes **zero network requests** after the page loads.

1. Disconnect and open the file. Pay one coin, ask about the light and check that Nell mentions her brother. You should reach **Far bank · 0 coins**.
2. Choose **Cross again**. Sing a lullaby, ask about the bell and look for the first loaf of the morning. You should reach **Far bank · 1 coin**.
3. Run `node test.mjs` with Node.js 20+ in a clean checkout. It checks all four combinations, replay, the visible instructions and the copy button without installing packages or contacting a service.

## Make a new crossing

Edit the `turns` array. Give each choice a button label (`action`), a fare (`cost`), a short observation for Nell (`cue`) and a handcrafted reply (`line`). JavaScript settles the fare and moves the boat before Nell speaks. For an AI-assisted edit, click **Copy AI Remix Prompt** and give your coding assistant the prompt and `index.html`. If an embed blocks clipboard access, copy the selected text manually.

## Optional live dialogue

For an independent remix, run this once in your new project directory. Adapt the task to your character. Use a different `--name` for another game in the same directory.

```sh
npx --yes create-4o2@latest --where browser --name last-ferry --task "Speak as Nell, a night ferry keeper. React to the given scene in one line of up to 120 characters. Dialogue only. Respect the stated outcome." --json
```

Paste only your public `taskId` between the quotes in `TASK_ID`. Never reuse a demo ID or another creator’s allocation. Never share private management credentials, owner tokens, Run Keys or setup files in Git, prompts, screenshots or uploads.

Each choice can send the current location and a written cue to [4O2](https://4o2.org/) and a model provider. Keep private details out of the cues. Light interactive calls use the built-in shared tier. The game rejects malformed lines and uses the written reply on timeout, a neutral fallback, an unavailable SDK or a busy pool. [Privacy](https://4o2.org/privacy)

## Publish on itch.io

1. From this folder, run `zip ../last-ferry.zip index.html LICENSE` to create a fresh archive with `index.html` at the root. Keep the MIT notice with copies.
2. Choose **HTML Game** in the [itch.io upload settings](https://itch.io/docs/creators/html5), upload the ZIP and enable browser play. Allow scrolling or fullscreen for the remix instructions.
3. In the embedded preview, try both routes. If configured, verify a real reply with your own task. Block `https://4o2.org/v1/4o2.js`, reload and repeat both routes. The written dialogue should return with the same coin totals.

[Agent skill](https://github.com/YunongDai2005/4o2-skill/blob/main/skills/4o2-connect/SKILL.md) · [Godot and Unity bridges](https://github.com/YunongDai2005/4o2-skill/tree/main/examples/game-engines) · [MIT license](LICENSE)
