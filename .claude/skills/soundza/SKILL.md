---
name: soundza
description: Find, audition and add free sound effects, ambience or music to a game, video or app with Soundza. Use when someone asks for sound effects, SFX, UI sounds, whooshes, transitions, ambience, background music, or to generate, edit and mix audio.
---

# Add sounds with Soundza

Soundza (soundza.com) offers sound effects, music and ambience for personal and commercial games without attribution. Search first, audition previews, download only selected assets and document provenance.

## Connect

Use the Soundza MCP tools if available. Otherwise, configure the remote MCP server with OAuth:

```sh
claude mcp add --transport http soundza https://mcp.soundza.com/mcp/oauth
```

Run `/mcp`, select Soundza, and sign in. For tools that use a key, store `SOUNDZA_API_KEY` in a gitignored local `.env`; never commit credentials.

## Audit project events

Read the game's current audio manager, gameplay events, and existing assets first. List concrete audio slots (UI selection, movement, casts, physical hits, criticals, damage, heals, shields, summons, deaths, victory, defeat, ambience and boss encounters). Preserve existing music and functional fallback sounds.

## Search and audition

For each slot, call `search_sounds` using a concrete query plus type/duration/mood filters. Show 3–5 candidates with their preview/listen URLs, lengths and rationale. The director chooses the final version. Never download a preview as a final audio asset.

## Download or generate

After selection, use `download_sound` and save the original file under an appropriately named audio directory, retaining the extension and traceability. If the catalog doesn't fit, call `generate_sound` for concise, specific requests (up to 10 seconds); label generated audio and audition alternatives before saving. For music use `generate_music`. Respect account limits.

## Integration

Use `src/audio/sfx.ts`, the existing event-driven sound layer, rather than building a parallel audio architecture. Keep a manifest mapping logical slots to files and original Soundza IDs/pages. Respect `sync_ms` so sound impacts align with animation. Avoid loudness buildup when multiple events trigger simultaneously; mix music lower than SFX. Preserve mute, volume, browser interaction restrictions and cooperative synchronization.

## Game-specific work

The current Runas del Abismo implementation uses synthesized Web Audio SFX and pre-existing MP3 music. Replace audio incrementally, keep the synthesized fallback until assets are validated, and do not change game mechanics or networking. Record any credits/licensing constraints and validate the production build after modifying code.

## Limits

Free accounts permit library searches without sign-in, while downloads and generation usually require sign-in. Do not redistribute unchanged raw sounds as standalone products, use files to train AI, or expose API keys.

Source: https://github.com/soundza/soundza-mcp/blob/main/skills/soundza/SKILL.md
