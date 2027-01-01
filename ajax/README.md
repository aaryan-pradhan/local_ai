# Ajax

[Ajax](https://huggingface.co/pewdsiepie/Ajax-9B-GGUF), PewDiePie's general purpose model, running in his app [Odysseus](https://github.com/odysseus-dev/odysseus). This uses the 4-bit version.

## Start

```sh
cd ajax/odysseus
./start-macos.sh
```

It opens http://127.0.0.1:7860. In **Cookbook > Launch**, open Ajax-9B-GGUF and use these settings on a 16 GB Mac:

- Context 32768. At 16384 Odysseus leaves almost no room for the chat, and Ajax forgets earlier messages.
- Router On. It is a small model that picks the tools for each message and turns thinking off for simple ones. Without it, every chat starts by reading about 20,000 tokens.
- Vision off.

After a launch, Odysseus has Ajax read its tools once. Chats are slow until that ends, so give it a few minutes.

To stop, use **Cookbook > Active > Stop all**, then press Ctrl+C in the terminal.

## First time

1. Get the version of Odysseus tested here:

   ```sh
   git clone https://github.com/odysseus-dev/odysseus ajax/odysseus
   git -C ajax/odysseus checkout f9c5f2e
   ```

2. Copy `.env.example` to `.env` inside it, then add:

   ```sh
   AUTH_ENABLED=true
   LOCALHOST_BYPASS=false
   ODYSSEUS_WORKSPACE_DEFAULT=/Users/<you>/Ajax Private
   HF_HOME=/path/to/local_ai/ajax/models
   ODYSSEUS_SPEC_ROUTER_TIMEOUT=20
   ```

3. Create the folder `~/Ajax Private`.
4. Before the first chat, turn off **Settings > Agent Tools > Agent > Run commands without a sandbox**.
5. In **Cookbook**, download "GGUF 4-bit, 7 GB".

The Router time limit is 3 seconds by default. That is too short while the Mac is busy, and Odysseus then goes on without Router for 10 minutes.

## Files outside this folder

- `~/.local/share/odysseus/ajax-router`: Router, 2.6 GB. The first launch with Router On downloads it.
- `~/.agent-browser`: the browser Odysseus uses, about 400 MB.
- `~/Ajax Private`: the folder you share with Ajax.

## What it can reach

With **Run commands without a sandbox** off, Ajax cannot run commands, and its file tools stay inside the workspace folder. Odysseus enforces this, not macOS. If it is on, its commands can reach every file you can.

Web searches go to Google, Brave and DuckDuckGo.
