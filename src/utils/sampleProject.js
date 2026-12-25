// Mintaprojekt az üres kezdőoldalhoz — egy kis hegesztett keret darabjai
const row = (type, size, cutLength, quantity) => ({ quality: 'S235', type, size, cutLength, quantity });

export const SAMPLE_PROJECT_NAME = 'Mintaprojekt';
export const SAMPLE_CUT_LOSS = 3;

export const SAMPLE_ROWS = [
  row('Zártszelvény', '60x60x3', 2400, 4),
  row('Zártszelvény', '60x60x3', 1450, 6),
  row('Zártszelvény', '60x60x3', 620, 8),
  row('Zártszelvény', '40x40x2', 1380, 10),
  row('Zártszelvény', '40x40x2', 750, 12),
  row('Laposacél', '40x5', 980, 8),
  row('Laposacél', '40x5', 320, 24),
  row('Szögacél', '50x50x5', 1850, 6),
  row('Köranyag', 'D16', 420, 16),
];
