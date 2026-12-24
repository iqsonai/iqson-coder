# IQ Son Coder

An AI coding agent for your editor and your terminal. Give it a task in plain language: it reads your project, edits
files, runs commands and checks its own work.

This repository holds the downloads and release notes. The source code is not published here.

## Get it

| Where | How |
| --- | --- |
| **VS Code** | [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=iqson.iqson-coder), or search for "IQ Son Coder" in the Extensions view |
| **JetBrains IDEs** (PhpStorm, IntelliJ IDEA, PyCharm, WebStorm, GoLand, ...) | [JetBrains Marketplace](https://plugins.jetbrains.com/plugin/37687-iq-son-coder) (in review), or download the zip from [Releases](../../releases/latest) and use *Settings → Plugins → ⚙ → Install Plugin from Disk…* |
| **Terminal** | `npm install -g iqson-coder`, then run `iqson` ([npm](https://www.npmjs.com/package/iqson-coder)) |
| **Zed** and other ACP editors | Install the terminal app, then add `"agent_servers": { "IQ Son": { "command": "iqson", "args": ["acp"] } }` to Zed's `settings.json` and start an IQ Son thread in the agent panel |

Every file is also on the [Releases](../../releases) page.

## Start

1. Open <https://iqson.ai/developer> and press **Create coding key**. Copy the key (it starts with `iq-`).
2. Paste the key into the IQ Son Coder panel (or into the terminal when it asks).
3. Open a project and type a task.

## Good to know

- Every request is paid from your own IQ Son wallet. The balance is shown in the tool.
- "Full access" lets the agent work without asking. "Ask first" asks before changes and commands.
- Changes made in a task can be undone from the panel ("Undo all").
- Your task and the parts of the project it needs are sent to iqson.ai to get an answer from the AI model.
  [Privacy policy](https://iqson.ai/en/privacy) · [Terms of use](https://iqson.ai/en/terms) ·
  [Licence](https://iqson.ai/legal/iqson-coder-eula.html)

## Requirements

- VS Code 1.90 or newer.
- JetBrains IDEs 2024.1 or newer. Windows (x64) needs nothing else; on macOS, Linux and Windows on ARM, Node.js 20 or
  newer has to be installed.
- Terminal and Zed: Node.js 18.17 or newer.

## Help

Questions and problems: open an [issue](../../issues) or write to us through <https://iqson.ai>.
