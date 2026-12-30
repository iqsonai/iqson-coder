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

## UI components and public repositories

Try “Build a pricing section using a Coder Pro example” or “Find a public Vite template and check its license.” The agent can search and read source files in both Plan and Code. It uses the normal workspace editing tools to adapt a component in Code.

The online library uses your IQ Son connection where supported. Both clients also recognize a dedicated library connection from `iqson library connect` or `IQSON_LIBRARY_TOKEN`. When the service is unavailable, the agent can use 11 bundled HTML and Tailwind examples. Ten are adapted from Mark Mead’s MIT-licensed components in the Coder Pro archive. Their license text accompanies the source.

If you already use a dedicated Coder Pro HTTP profile in the Codex CLI, run `iqson library link-mcp <profile-name> https://<host>/api/library/mcp` with its exact registered URL. Verify with `iqson library status` and `iqson library search tabs --framework=react`. IQ Son saves the name and URL locally. It checks the original profile on each read and uses the library authorization only at that endpoint. Both clients must have access to the Codex CLI. A dedicated library token takes precedence. Run `iqson library disconnect` to remove the saved link without modifying the original profile. Text bundles work with `iqson library get <id> <folder>`. Binary assets require a dedicated REST connection.

GitHub searches are public and anonymous. The client sends search terms, repository names, paths and refs to GitHub. Keep those terms public. If live search is unavailable, the agent can suggest repositories from a small local index. Verify licenses and retain required notices before reusing source.

## Good to know

- Every request is paid from your own IQ Son wallet. `/wallet` shows the balance; top it up on
  https://iqson.ai/wallet.
- `/model` lists the models IQ Son offers for coding; `/model 2` picks one. The choice is remembered.
- `/plan` keeps the agent in read-only mode until you explicitly switch with `/code` or approve the plan with `go`. `/undo` reverts the changes of the task.
- `/power auto` restores adaptive routing. `/power 1`, `/power 2` and `/power 3` select Lite, Plus and Max. The choice is saved.
- `iqson --power max -p "run the tests"` and `iqson --model <id> -p "task"` override the saved selection for one invocation.
- `iqson -p "task"` runs non-interactively with automatic approvals. Exit code 0 means the agent finished its response, 1 means an error or unfinished task and 2 means invalid arguments. Check test results separately.
- `iqson --ask` prompts before applying changes and running commands. Press Enter to decline. Use it without `-p` or `-y`.
- `/history` lists recent tasks in this folder. Use `/resume 1` or `iqson -r 1` to open the first one. Deleting the active conversation starts a fresh session without reverting file changes.
- `/help` lists every command.
- Project instructions: put them in `AGENTS.md` or `.iqson.md` in the project root.
- Settings and history live in `~/.iqson`.

## Working in the terminal

Use `/timeline` for grouped activity and durations, `/checklist` for the latest plan, and `/changes` for the net diff of files tracked by edit tools. The checklist follows the agent's updates. If the agent sends no plan it summarizes observed tool groups. Shell edits outside the edit tools may require `git diff`.

`/context` reports the share of the CLI history buffer and the latest input token count. The buffer is measured in characters. The model's own context window may differ. `/cost` estimates the token price using the model selected for each response. A zero rate is distinct from an unavailable rate. Check `/wallet` for credit and allowances.

Max prefers Claude Opus 5.6 on backend work and GPT 6.3 Astra on frontend work when the account lists compatible models. If a preference is unavailable the service can choose another Max model. Manual model choices stay fixed.

### Working in parallel

- `/bg review the CSS` starts a Plan task with an independent conversation. Up to four background jobs can run at once.
- `/bg --code fix the failing test` starts an editing job with automatic approvals. The terminal must be in Code mode with auto-approval enabled. Only one background writer can run in this terminal. Other reviews share the folder and may see changes.
- `/jobs` lists status and duration. `/job 1` shows recent output. `/wait 1` or `/wait` waits for results. `/stop 1` cancels a job. Use `/stop` without a number to cancel the foreground turn. Press Ctrl+C during `/wait` to stop waiting without cancelling the jobs. Exiting stops active jobs.
- Each job uses the model selected at launch. Separate terminal windows are independent.

### Phone and language

`/phone qr` shows the login page without enabling control. `/phone on` connects the foreground conversation to your signed-in account. New messages, tool previews, diffs and command output are shared with the service while connected. The phone can send tasks, stop work and answer prompts. Use `/phone off` to disconnect. The QR contains only the public page address.

For Persian use `/set rtl auto`, `/set rtl shape`, `/set rtl on` or `/set rtl off` and restart the terminal. Redirected output retains its original Unicode order.

## Short tasks

A simple Plan has a budget of three model turns, including the answer. Medium and complex plans get up to six and twelve. A smaller `/set maxSteps` value takes precedence. The terminal asks for a direct answer as soon as the agent repeats an inspection. A turn can contain several independent reads.

Small Code tasks skip the checklist unless requested. Edits and tests can continue within your normal step limit. A repeated query can run again after an edit. Use `/timeline`, `/changes`, `/context` or `/cost` to see the details behind the compact status line.
