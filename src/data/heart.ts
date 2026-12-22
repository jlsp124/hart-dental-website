// The 32 pieces in the team transition and the low-power silhouette share a grid.
export const heart = [".##..##.", "########", "########", ".######.", "..####..", "...##..."]
  .flatMap((line, row) => [...line].flatMap((cell, col) => cell === "#" ? [{ col, row }] : []));
