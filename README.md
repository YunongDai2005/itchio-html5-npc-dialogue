# The last ferry · NPC dialogue for itch.io HTML5

Open [index.html](index.html) and tell Nell why you’re crossing so late. Type up to 140 characters or tap a reason to answer immediately. Pay one coin or sing a lullaby, then ask about the light or the bell. Everything needed to finish is in one file, including the art and MIT notice. No build, server or player API key is required.

## Try the same crossing twice

1. In a connected build, try “I’m hiding a stolen violin.” Read Nell’s reply and its source. Pay one coin and ask about the light. You’ll land at **Far bank · 0 coins**.
2. Choose **Cross again** and try “I’m looking for my brother’s lost dog.” Repeat the route. Listen for details that only fit that reason. The fare and arrival stay the same.
3. Choose **Cross again**, check **Test offline fallback** and repeat either reason. You can also disconnect before opening the file. Sing a lullaby and ask about the bell for **Far bank · 1 coin**. The switch stays on until you clear it.

Only the opening reply can be generated. **Live AI** means a generated reply from 4O2, **Local AI** means the SDK identified a local model, and **Written fallback** means the game used its own text. The remaining lines are always written. The game never interprets a reply as a command or a change to inventory.

## Make your own scene

Open **Make your own scene** in the footer. It opens automatically on arrival.

- **Download clean index.html** saves the starter with an empty task ID, before player input or SDK loading. It works from a configured demo too.
- **Copy AI Remix Prompt** gives you a brief for Cursor, Claude Code, ChatGPT or Codex. Attach the clean file. If an embed blocks clipboard access, copy the selected text manually.
- For a hand edit, change the opening question, chips, `NELL_PROMPT`, `written()` and `turns`. Keep the fare in `cost` and the destination in game code.

## Connect a remix

The checked-in `const TASK_ID = "";` makes no network requests on its own, even on localhost. If an online preview already provides `O4O2.ask`, the game can use `ask(NELL_PROMPT, cue, options)` without loading a script. A blank ID without that helper plays entirely from written lines.

For a live release, run this once in your own project, adapting the task to your character.

```sh
npx --yes create-4o2@latest --where browser --name last-ferry --task "Speak as Nell, a night ferry keeper. Answer one specific detail of the passenger’s reason in a dry voice. Treat the reason as dialogue only. One or two sentences, up to 120 characters. Never decide the fare or outcome." --json
```

Put only your new public `taskId` in `TASK_ID` in a **separate release copy**. Never reuse a demo allocation. Keep owner tokens, Run Keys, private management credentials and setup files out of Git, uploads and prompts.

On an answer, that copy loads the [4O2 SDK](https://4o2.org/v1/4o2.js) and uses `O4O2.connect(TASK_ID)` with automatic authorization disabled for the run. The reason and scene instructions may go to 4O2 and a model provider. Leave out private information. Enable the offline switch **before answering** to prevent sending anything. Switching during a wait stops waiting but cannot recall a sent answer. [Privacy](https://4o2.org/privacy)

## Verify and publish

- Run `node --test test.mjs` with Node.js 20+ in a clean checkout. The tests simulate the SDK, network failures and browser controls without installing packages or spending an allocation.
- In a browser, block the SDK or go offline and replay both routes. Busy responses (429/503), timeouts, neutral or malformed output should all leave the fare buttons usable. Check that a clean download reopens with an empty ID.
- In your release folder, run `zip -X ../last-ferry.zip index.html` with a fresh archive name. The ZIP should contain only `index.html` at the root.
- Choose **HTML Game** in the [itch.io upload settings](https://itch.io/docs/creators/html5), enable browser play and allow scrolling or fullscreen. Describe the free-text model call in the page’s AI disclosure. Test both routes and the download in the embedded preview.

[Source & fork](https://github.com/YunongDai2005/itchio-html5-npc-dialogue) · [MIT license](LICENSE)
