## Choose models from the inputs

Use this policy for both estimates and submissions. Honor the user's explicit model, mode, settings and budget first. Keep the conversation in the user's language. For a remix, inherit the reference's duration, aspect ratio, spoken language and rhythm where supported. Otherwise use the storyboard duration above, vertical 9:16 and English dialogue. Keep 720p and native audio on by default. Deliver one video without added subtitles or watermarks unless requested. Recommend one plan without asking the user to pick from a catalog.

### Stills — Seedream 5.5

- With a product photo, creator photo or layout reference, use `seedream/5-5-image-to-image`. Bind each reference with its own `--image` and specify its role. For a new fictional creator from text alone use `seedream/5-5-text-to-image` without image flags.
- Explicitly set `--param resolution=1k --param output_count=1` and the intended aspect ratio. Match the video for a scene still. For a requested character sheet use a landscape canvas with front, side and back full-body views above matching head close-ups. A layout sample supplies only the grid and poses.
- With a product alone or product plus creator, plan one combined creator/product/scene still. With a product and reference clip but no creator, use the still to establish the new creator. Skip extra paid stills when supplied references suffice, especially with a creator, product and clip together. Do not automatically generate a separate character sheet.

### Video — HappyWan 720p

- Default to `alibaba/happy-wan/reference-to-video` for combined stills, separate references and remixes. Pass images via `--image` and the authorized motion reference via `--video`. With a clip plus creator and product, bind all three directly. Use the clip for timing and action, preserving the new identities. Do not edit the source just because a clip was attached.
- Use `alibaba/happy-wan/image-to-video` when the user supplies a finished starting frame to animate without a motion clip. Use `alibaba/happy-wan/edit-video` only for explicit edits to existing footage. Edit mode inherits the source timing and framing. Omit unsupported flags.
- Explicitly pass `--param resolution=720p --param generate_audio=true` and, for reference or first-frame generation, `--param duration_seconds={{duration}} --param aspect_ratio=9:16` for a default shoot. Replace these values with the resolved brief for a remix or override. For silence or an authorized original soundtrack, disable generated audio and plan any requested local audio sync. Never assume the CLI defaults match the brief.

### Exceptions

Check the current model schema, account access, membership and estimates before committing. If the user asks for a cheaper preview, compare HappyWan 480p against the original quote. If a default is unavailable, consider GPT Image 2 for stills, Wan 3.0 for compatible video tasks or Seedance 2.5 Draft for a compatible remix. Verify the actual model ID, input support, resolution, price and permissions first. Explain tradeoffs and obtain approval for any substitution or change of scope. If no suitable model is available, stop before spending. Never silently downgrade or retry.
