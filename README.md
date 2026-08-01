# 🧺 Groceries

A calm, iOS-flavoured grocery list PWA. Zero dependencies, zero build step — plain HTML/CSS/ES modules. Works fully offline; optional cross-device sync via Supabase.

## Features

- **Permanent emoji catalog** — ~180 items across 11 categories. Open the sheet, scroll, tap many items at once, add them in one go. Tap an item repeatedly to bump the quantity.
- **iOS sheet** — swipe down anywhere on the sheet to dismiss, with velocity-based flick detection, rubber-banding, and the background app scaling back like a native modal.
- **Full editing** — add/edit/delete both list items and catalog items. Swipe a row left for Edit / Delete.
- **Check off + Done shopping** — completed items collapse into a "Completed" section; one button clears the shop when you're finished.
- **Quick add** — paste or type multiple lines; emoji is auto-guessed from the catalog.
- **Motion** — spring easing curves throughout, staggered row entrances, condensing large title, haptics where supported.
- **Dark mode** — follows the system automatically.

## Deploy to GitHub Pages

1. Create a repo and push these files to the root of the `main` branch.
2. Settings → Pages → Source: **Deploy from a branch**, branch `main`, folder `/ (root)`.
3. Open the URL on iPhone in Safari → Share → **Add to Home Screen**.

All paths are relative, so it works from a project subpath (`user.github.io/repo/`) with no config.

## Optional: cross-device sync (Supabase)

Nothing is committed to the repo — you paste your keys into the app's Settings sheet on each device, and they live in that device's `localStorage`.

**1. Create a free Supabase project**, then run this in the SQL editor:

```sql
create table if not exists public.grocery_state (
  room        text primary key,
  payload     jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

alter table public.grocery_state enable row level security;

-- Anyone holding the anon key can read/write a room. Security comes from the
-- room code being unguessable, so use something long and random.
create policy "anon read"   on public.grocery_state for select using (true);
create policy "anon insert" on public.grocery_state for insert with check (true);
create policy "anon update" on public.grocery_state for update using (true) with check (true);
```

**2. In the app:** tap the gear icon and fill in

| Field | Where to find it |
|---|---|
| Project URL | Supabase → Settings → API → Project URL |
| Anon key | Supabase → Settings → API → `anon` `public` key |
| Room code | Anything you invent, e.g. `zeyno-kitchen-8f3k29` |

Enter the **same room code** on every device. Tap Save.

**How it syncs:** the whole list is one JSON document per room. The app pushes on every change (debounced ~600ms) and pulls every 6 seconds while visible, plus on focus and on reconnect. Conflicts resolve last-write-wins. Offline edits are kept locally and pushed when you're back online.

> The anon key is a public client key by design, but treat your room code like a password — anyone with both can read and edit your list.

## Files

```
index.html            markup + sheet scaffolding
styles.css            all styling, iOS tokens, motion
app.js                state, rendering, gestures, sheets
catalog.js            seed grocery catalog
sync.js               localStorage store + Supabase REST sync
sw.js                 offline service worker
manifest.webmanifest
favicon.ico           multi-res (16→256)
icons/                app + home screen icons
tools/make_icons.py   regenerates every icon from code
```

## Icon

A smiling brushed-steel fridge with two sticky notes on the door — drawn entirely in code, no source art to keep in sync. Regenerate with:

```bash
python3 tools/make_icons.py    # needs pillow + numpy
```

It writes `icons/icon-{16…1024}.png`, maskable variants at 192 and 512, and a multi-resolution `favicon.ico`. Sizes at or below 32px automatically drop the note glyphs and thicken the face so the mark stays legible in a browser tab. Tweak the proportions at the top of `draw_fridge()`.

## Notes

- Bump `CACHE = "groceries-vN"` in `sw.js` after edits so devices pick up the new version.
- **Reset Catalog to Default** in Settings restores the seed list.
- **Export Data (JSON)** downloads a full backup.
