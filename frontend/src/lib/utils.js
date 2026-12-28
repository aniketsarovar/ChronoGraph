/**
 * Lightweight class-name merger for shadcn/21st.dev style UI primitives.
 * Filters out falsy values and joins classes cleanly without extra deps.
 */
export function cn(...inputs) {
  return inputs
    .flatMap((value) => (Array.isArray(value) ? value : [value]))
    .filter((value) => typeof value === 'string' && value.trim().length > 0)
    .join(' ');
}
