// The stops of the dive, top to bottom. `depth` is what the gauge shows in metres; `x` moves the camera sideways
// and `z` sets how far back it stands.
// The text of each stop lives in index.html, in the section with the same id.
export const STOPS = [
  { id: 'surface', label: 'Surface', depth: 0, year: 'today' },
  { id: 'dimenso', label: 'Dimenso', depth: 35, year: '2026' },
  { id: 'research', label: 'Whale codas', depth: 120, year: '2026' },
  { id: 'tesla', label: 'Tesla', depth: 280, year: '2025' },
  { id: 'dlr', label: 'DLR', depth: 450, year: '2025' },
  { id: 'tufts', label: 'Tufts', depth: 700, year: '2019–26' },
  { id: 'specimens', label: 'Specimens', depth: 900, year: '2016–26' },
  { id: 'crossings', label: 'First crossings', depth: 1200, year: '2017–21' },
  { id: 'plastisseiro', label: 'Plastisseiro', depth: 1600, year: '2016' },
  { id: 'origin', label: 'Goiânia', depth: 2000, year: '2014', x: 3.2, z: 23 },
  { id: 'contact', label: 'Contact', depth: 2000, year: '2014', x: -4, z: 20 },
];

// Click times in seconds for a few coda types. Synthesised and illustrative, not field recordings.
export const CODAS = {
  '1+1+3': [0, 0.34, 0.68, 0.8, 0.92],
  '5R1': [0, 0.19, 0.38, 0.57, 0.76],
  '4R2': [0, 0.27, 0.54, 0.81],
  '2+3': [0, 0.13, 0.52, 0.64, 0.76],
};

// One colour per kind of project, used for its creature in the shoal and its dot in the list.
export const KIND = {
  ai: ['#4fe3b0', 'AI / ML'],
  web: ['#5fb4ff', 'Full-stack'],
  data: ['#ffc53d', 'Data'],
  design: ['#ff7fb8', 'Design & community'],
  side: ['#ff8a3d', 'Side builds'],
};
