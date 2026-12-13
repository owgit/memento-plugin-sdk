# Memento Plugin SDK

Build a local workflow for [Memento Capture](https://mementocapture.com/marketplace/) on Mac. A plugin is a small JSON file. The SDK runs in your editor or terminal. The Mac app imports the JSON and asks the user to approve the actions.

## Try a project timer

Use Node.js 22 or later. No dependencies or account are required.

```sh
git clone https://github.com/owgit/memento-plugin-sdk.git
cd memento-plugin-sdk
node plugins/cli.mjs init site MyProject.plugin.json
node plugins/cli.mjs check MyProject.plugin.json
```

Open the file and replace `github.com` with your project’s hostname. Edit the card message and check the file again. In Memento Capture 2.3.18 or later, choose **Marketplace → Import plugin…** from the menu bar. Review the permissions before enabling it. Check the timer in Installed while visiting your site.

Automatic rules need active recording and private browsing protection. Website rules also require browser access and saved URLs. Island cards require macOS 26 or later.

## Choose a trigger

| CLI template | Trigger | Compatible actions |
| --- | --- | --- |
| `site` | HTTPS hostname, lowercase without a path | Show a card, track time, launch an app |
| `app` | App selected locally | Show a card, track time, launch an app |
| `daily` | Local minute of day, 0 to 1439 | Launch an app |
| `manual` | User starts it | Show a card, launch an app or run a shortcut |

A shortcut needs confirmation every time. Use either a shortcut or an app launch in a workflow. Users select the apps on their own Macs. Plugin files cannot carry approvals, paths, credentials or executable code.

## Create a card with JavaScript

Save this as `example.mjs` in the repository root and run `node example.mjs`.

```js
import { writeFileSync } from "node:fs";
import { defineWorkflow } from "./plugins/sdk.mjs";

const card = defineWorkflow({
  name: "Review break",
  when: "manual",
  actions: ["island.card"],
  message: "What is the next small task?"
});
writeFileSync("Review.plugin.json", JSON.stringify(card, null, 2), { flag: "wx" });
```

Run `node plugins/cli.mjs check Review.plugin.json`. The validator checks workflow v2 files up to 8192 UTF-8 bytes. Passing validation grants no permissions.

## Work with Claude or Codex

> Read plugins/sdk.mjs and its examples. Create a version 2 workflow that tracks time on example.org. Request only the necessary permissions. Save it as Project.plugin.json and run node plugins/cli.mjs check Project.plugin.json. Explain what I must approve on my Mac.

Run the offline test suite with `node --test tests/*.test.mjs`. For another example, see [Räknepaus](plugins/Raknepaus.plugin.json), a Swedish exercise that lets the user choose a calculator locally.

## License

The SDK, documentation and examples in this repository are available under the [MIT License](LICENSE). You can build and sell your own plugins. Include the copyright and permission notice when redistributing copies or substantial portions of the SDK. Memento Capture and its branding are separate. This repository does not include the Mac app or grant a license to its source.
