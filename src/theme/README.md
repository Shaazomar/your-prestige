# Colour mode (public site)

Everything about light/dark lives in this folder.

| File | Change it to |
|---|---|
| `theme.css` | adjust any colour, in either mode |
| `config.ts` | change the default, storage key or browser bar colours |
| `ThemeToggle.tsx` | change the switch button |

Rules for new components:

- Use the token classes (`bg-canvas`, `bg-surface`, `text-text`, `text-muted`,
  `border-line`). They flip by themselves; you rarely need `dark:`.
- Colours that must **not** flip: `bg-night` (dark bands), `text-on-gold`
  (type on gold or white buttons), `bg-well` / `bg-white` (behind product
  cut-outs), `text-white` (over photos).
- Dark mode only applies where a `data-site` ancestor exists, so the admin is
  never affected.
