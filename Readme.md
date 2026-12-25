# PromptCraft

A prompt engineering game. Each question shows a target, and the player writes a prompt that makes the AI output exactly that target without using it in the prompt.

## Structure
- `frontend/`: React app, hosted on Cloudflare Pages (project `promptcraft`)
- `server/`: Cloudflare Worker `promptcraft-backend`, which calls the AI and checks its answer
- `data/`: questions, hints and system instructions

## The AI model
The Worker uses Workers AI through the built-in `AI` binding, so there is no API key to set up. The model is `CLOUDFLARE_MODEL` in `server/wrangler.toml`. Cloudflare retires old models from time to time. If the game says the AI is not available, check the [model list](https://developers.cloudflare.com/workers-ai/models/) and change that line.

## Deploying
Pushing to `main` deploys both the page and the Worker. Pushing any other branch creates a preview of both at `https://<branch>.promptcraft-1th.pages.dev`. Values in `server/wrangler.toml` replace the variables set in the Cloudflare dashboard.

## Running it locally
You need Node.js 22 or newer.

On Windows, run `start.bat` or `start.ps1`. Or, in two terminals:

```bash
cd server
npm install
npx wrangler login   # first time only
npm run dev          # http://127.0.0.1:8787
```

```bash
cd frontend
npm install
npm start            # http://localhost:3000
```

AI calls run on your Cloudflare account even in local development, so they count towards your daily allowance.

## Game rules
- 20 questions of increasing difficulty, matched exactly. Curly and straight apostrophes both count.
- A win scores 10, minus 2 per hint and 1 per extra prompt, times the difficulty. Only the first win on each question counts.
- A blocked prompt, or an AI failure, does not cost an attempt.
- Prompts can be up to 500 characters, and each player can send about 10 a minute.
