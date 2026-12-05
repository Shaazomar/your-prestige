const COLUMNS = 6;
const ROWS = 4;
const SHADES = ["bg-gold", "bg-line-strong", "bg-gold/35", "bg-line"];

/**
 * Decorative wall of quarter-circle tiles that turn one after another, like a
 * pattern being laid out. CSS only; still under reduced motion.
 */
export function TilePattern() {
  return (
    <div aria-hidden="true" className="ml-auto grid w-full max-w-md grid-cols-6 gap-1.5">
      {Array.from({ length: COLUMNS * ROWS }, (_, i) => {
        const column = i % COLUMNS;
        const row = Math.floor(i / COLUMNS);
        return (
          <span key={i} className="relative aspect-square overflow-hidden rounded-lg bg-secondary">
            <span
              className="absolute inset-0 animate-tile-turn"
              style={{ animationDelay: `${(column + row) * 0.35 - 12}s`, rotate: `${((column * 3 + row) % 4) * 90}deg` }}
            >
              <span className={`block h-full w-full rounded-tl-full ${SHADES[(column + row * 2) % SHADES.length]}`} />
            </span>
          </span>
        );
      })}
    </div>
  );
}
