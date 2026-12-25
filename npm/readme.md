<p align="center">
  <a href="https://iqson.ai"><img src="https://iqson.ai/icon.png" alt="IQ Son" width="96" height="96"></a>
</p>

# IQ Son Coder

An AI coding agent for your terminal. It reads your project, edits files, runs commands and checks its own work.
You give it a task in plain language.

## Install

```sh
npm install -g iqson-coder
```

Node.js 18.17 or newer.

## Start

1. Open https://iqson.ai/developer and press **Create coding key**. Copy the key (it starts with `iq-`).
2. In your project folder run:

   ```sh
   iqson
   ```

3. Paste the key when asked, then type a task, for example: `add a /health route and a test`.

## Inside an editor (Zed and other ACP editors)

`iqson acp` runs the same agent inside any editor that speaks the
[Agent Client Protocol](https://agentclientprotocol.com). Sign in once in a terminal first (run `iqson` and paste
your key), then add this to Zed's `settings.json`:

```json
{
  "agent_servers": {
    "IQ Son": { "type": "custom", "command": "iqson", "args": ["acp"] }
  }
}
```

On Windows write `"command": "iqson.cmd"` instead of `"iqson"`.

Open the agent panel and start a new **IQ Son** thread. The mode (Auto, Ask, Plan) and the model are picked in the
panel; tasks started there also show up in `/history` in the terminal.

## Good to know

- Every request is paid from your own IQ Son wallet. `/wallet` shows the balance; top it up on
  https://iqson.ai/wallet.
- `/model` lists the models IQ Son offers for coding; `/model 2` picks one. The choice is remembered.
- `/plan` switches to read-only planning, `/code` back to editing. `/undo` reverts the changes of the task.
- `iqson -p "task"` runs one task and exits (for scripts). `iqson --ask` asks before each edit and command.
- `/help` lists every command.
- Project instructions: put them in `AGENTS.md` or `.iqson.md` in the project root.
- Settings and history live in `~/.iqson`.
