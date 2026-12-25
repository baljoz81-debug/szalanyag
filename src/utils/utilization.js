// Kihasználtság → szín (80% felett jó, 60% felett közepes)
export const utilizationColor = (u) => {
  if (u >= 0.8) return 'text-status-green';
  if (u >= 0.6) return 'text-status-yellow';
  return 'text-status-red';
};
