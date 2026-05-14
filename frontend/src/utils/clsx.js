// Simple className utility (no extra deps needed)
export function clsx(...args) {
  return args.filter(Boolean).join(' ')
}
