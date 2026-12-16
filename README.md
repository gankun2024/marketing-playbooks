# Marketing Playbooks

Six independent UGC video skills for Codex and Claude Code. Start with a product photo. Add a creator photo to control casting or a reference video to guide timing, camera work and gestures.

[Open the free installation guide](https://marketing-playbooks.com/guide/)

| Skill | What it makes |
| --- | --- |
| [ugc-how-to-tutorial](skills/ugc-how-to-tutorial/SKILL.md) | Teach one technique by showing a common mistake and correcting it on camera. |
| [ugc-product-review](skills/ugc-product-review/SKILL.md) | Give a hands-on verdict backed by two visible details. |
| [ugc-problem-solution](skills/ugc-problem-solution/SKILL.md) | Open on an everyday frustration and demonstrate the fix in the same scene. |
| [ugc-unboxing-try-on](skills/ugc-unboxing-try-on/SKILL.md) | Reveal a garment from its package and put its fit to a movement test. |
| [ugc-fashion-try-on](skills/ugc-fashion-try-on/SKILL.md) | Model an outfit through fabric details, silhouette and natural movement. |
| [ugc-taste-test](skills/ugc-taste-test/SKILL.md) | Capture a first bite, a pause and a specific sensory reaction to food or drink. |

## Install

Use Node.js 24 with npm, Git and FFmpeg including ffprobe. Run these commands for Codex. For Claude Code replace `codex` with `claude-code`. The first command installs the full collection. To install just one skill, replace `'*'` with its name from the table. Skip dependencies already installed.

```sh
npx -y skills add gankun2024/marketing-playbooks -g -a codex --skill '*' -y
npx -y skills add hypit-ai/hypit -g -a codex --skill hypit -y
npm install -g @hypit/hypit @cuty-ai/cli
hypit version
cuty --version
cuty auth status --json
```

A signed-out status is fine. Start a new agent session if needed. Attach a photo and ask “Use ugc-product-review to plan a 15-second demo of my tumbler. Show the lid, handle and sip. Show me the script before generation.” For a remix, attach a clip and add “Match these cuts with a new creator and setting.”

## How it works

Your agent reads [Hypit](https://github.com/hypit-ai/hypit) for direction and analyzes footage locally. Only [Cuty CLI](https://www.cuty.ai/cli) generates media. Sign in via the browser when ready. The agent quotes credits before generation and waits for approval. Planning consumes no Cuty credits. Your agent provider may charge separately. Submit only assets you have permission to use. Review product claims and generated results before publishing.

## Default models

Use Seedream 5.5 at 1K when a new image is needed and HappyWan at 720p with native audio for video. A new shoot defaults to 9:16 with English dialogue and lasts 15 seconds (12 for a taste test). A remix follows the supplied clip’s pacing, aspect and language. You can override these preferences. Your agent checks availability and quotes the plan before generating.

## Maintain

Edit src/formats.json, src/model-policy.md and src/workflow.md, then run `node build.mjs` and commit the generated skills too. Each folder is standalone. Check discovery with `npx -y skills add . --list`. To update a previously installed skill, back up local customizations and repeat the install command.
