# Ajax

[Ajax](https://huggingface.co/pewdsiepie/Ajax-9B-GGUF), PewDiePie's general purpose model, running in his app [Odysseus](https://github.com/odysseus-dev/odysseus). This uses the 4-bit version.

## Start

```sh
cd ajax/odysseus
./start-macos.sh
```

It opens http://127.0.0.1:7860. In **Cookbook**, launch Ajax with Context 32768, Vision off and Router off, then chat. On a 16 GB Mac the defaults leave too little memory. Turn thinking off for quick questions: with it on, Ajax can spend over 1,000 tokens before it answers. Press Ctrl+C in the terminal to stop the app, and stop the model in Cookbook.

## First time

1. Clone Odysseus: `git clone --depth 1 https://github.com/odysseus-dev/odysseus ajax/odysseus`
2. Copy `.env.example` to `.env` inside it, then add:

   ```sh
   AUTH_ENABLED=true
   LOCALHOST_BYPASS=false
   ODYSSEUS_WORKSPACE_DEFAULT=/Users/<you>/Ajax Private
   HF_HOME=/path/to/local_ai/ajax/models
   ```

3. Create the folder `~/Ajax Private`.
4. Before the first chat, turn off **Settings > Agent Tools > Agent > Run commands without a sandbox**.
5. In **Cookbook**, download "GGUF 4-bit, 7 GB".

## What it can reach

With that setting off, Ajax cannot run commands, and its file tools stay inside the workspace folder. Odysseus enforces this, not macOS. If the setting is on, its commands can reach every file you can.

Web searches go to Google, Brave and DuckDuckGo.
