import React, { useMemo, useState } from 'react';
import { Compass, ExternalLink, Globe2, MapPin } from 'lucide-react';
import { motion } from 'motion/react';
import { useTheme } from '../contexts/ThemeContext';

export interface WorldEdnaMarker {
  id: string;
  name: string;
  agency: string;
  location: string;
  region: string;
  lat: number;
  lon: number;
  coordsLabel: string;
  labelOffset?: { dx: number; dy: number };
  url: string;
  scope: string;
}

const MAP_WIDTH = 1000;
const MAP_HEIGHT = 460;
const LAT_MAX = 84;
const LAT_MIN = -58;

/** Equirectangular geographic projection (lon/lat -> SVG x/y) */
function projectCoords(lon: number, lat: number): { x: number; y: number } {
  const x = ((lon + 180) / 360) * MAP_WIDTH;
  const y = ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * MAP_HEIGHT;
  return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
}

function pointsToSvgPath(rings: Array<Array<[number, number]>>): string {
  return rings
    .map((ring) =>
      ring
        .map(([lon, lat], idx) => {
          const { x, y } = projectCoords(lon, lat);
          return `${idx === 0 ? 'M' : 'L'}${x},${y}`;
        })
        .join(' ') + ' Z'
    )
    .join(' ');
}

/** Realistic Natural-Earth-inspired equirectangular continent & major island coastlines [lon, lat] */
const CONTINENT_POLYGONS: Array<Array<[number, number]>> = [
  // North America & Central America
  [
    [-168, 65], [-162, 70], [-140, 70], [-125, 72], [-110, 74], [-95, 74], [-82, 70],
    [-80, 63], [-92, 60], [-85, 54], [-78, 52], [-66, 60], [-56, 52], [-60, 46],
    [-67, 45], [-70, 42], [-75, 38], [-76, 35], [-81, 31], [-80, 25], [-82, 27],
    [-84, 30], [-90, 29], [-97, 26], [-96, 19], [-90, 21], [-87, 21], [-88, 16],
    [-83, 15], [-84, 10], [-78, 8], [-82, 8], [-86, 11], [-92, 14], [-105, 19],
    [-110, 24], [-114, 31], [-117, 32], [-122, 37], [-124, 42], [-124, 48], [-131, 54],
    [-138, 59], [-150, 60], [-162, 55], [-166, 60],
  ],
  // Greenland
  [
    [-54, 60], [-44, 60], [-36, 66], [-22, 71], [-18, 77], [-25, 82], [-45, 83],
    [-62, 81], [-70, 77], [-58, 72], [-52, 66],
  ],
  // South America
  [
    [-78, 9], [-72, 11], [-62, 10], [-52, 4], [-48, 0], [-41, -3], [-35, -6],
    [-38, -13], [-40, -21], [-46, -24], [-50, -29], [-54, -34], [-58, -38], [-64, -41],
    [-66, -46], [-69, -52], [-68, -55], [-74, -53], [-75, -46], [-72, -37], [-71, -30],
    [-70, -18], [-77, -12], [-81, -5], [-79, 2],
  ],
  // Europe (including Scandinavia, Iberia, Italy, Balkans)
  [
    [-9, 37], [-9, 43], [-2, 44], [-4, 48], [2, 51], [8, 54], [9, 57], [5, 60],
    [10, 64], [18, 69], [28, 71], [32, 69], [28, 60], [22, 60], [19, 55], [13, 54],
    [24, 59], [30, 60], [42, 66], [56, 69], [60, 62], [50, 50], [42, 43], [36, 45],
    [30, 46], [28, 41], [23, 38], [20, 40], [14, 45], [16, 40], [12, 42], [9, 44],
    [4, 43], [0, 39], [-5, 36],
  ],
  // UK & Ireland
  [
    [-6, 50], [-5, 54], [-6, 58], [-2, 58], [0, 53], [1, 51],
  ],
  [
    [-10, 52], [-9, 55], [-6, 55], [-6, 52],
  ],
  // Africa
  [
    [-17, 15], [-16, 22], [-10, 30], [-6, 36], [3, 37], [11, 37], [12, 33], [20, 32],
    [32, 31], [35, 26], [40, 18], [43, 12], [51, 12], [49, 5], [41, -2], [40, -10],
    [35, -20], [33, -26], [28, -33], [19, -35], [15, -28], [12, -16], [12, -6],
    [9, 4], [3, 6], [-8, 4], [-14, 9],
  ],
  // Madagascar
  [
    [44, -25], [47, -25], [50, -15], [49, -12], [44, -17],
  ],
  // Asia (Middle East, Indian Peninsula, SE Asia, China, Siberia)
  [
    [27, 41], [36, 41], [41, 41], [48, 46], [52, 40], [50, 30], [56, 26], [59, 22],
    [54, 17], [44, 13], [35, 28], [36, 36], [48, 30], [57, 25], [62, 25], [68, 24],
    [72, 20], [74, 15], [77, 8], [80, 13], [85, 20], [89, 22], [92, 21], [96, 16],
    [100, 13], [103, 2], [104, 10], [109, 13], [108, 21], [114, 22], [120, 26],
    [122, 31], [119, 35], [122, 38], [126, 38], [129, 35], [130, 41], [138, 45],
    [142, 54], [155, 60], [163, 55], [178, 66], [168, 70], [140, 73], [110, 76],
    [85, 74], [68, 71], [60, 68], [58, 52], [45, 44],
  ],
  // Sri Lanka
  [
    [80, 9.6], [81.8, 7.6], [80.6, 6.0], [79.7, 7.5],
  ],
  // Japan
  [
    [130, 32], [134, 34], [140, 36], [142, 41], [145, 44], [141, 45], [139, 39], [135, 35], [131, 34],
  ],
  // Sumatra, Java, Borneo, Philippines
  [
    [95, 5], [100, 1], [105, -6], [114, -8], [106, -7], [98, 2],
  ],
  [
    [109, 1], [117, 6], [118, -2], [112, -3],
  ],
  [
    [120, 18], [123, 14], [126, 7], [122, 9], [120, 14],
  ],
  // Australia
  [
    [114, -22], [122, -17], [130, -12], [136, -12], [137, -15], [142, -11], [146, -18],
    [153, -27], [151, -34], [148, -38], [141, -38], [136, -35], [129, -32], [121, -34],
    [115, -34], [114, -27],
  ],
  // New Zealand
  [
    [173, -35], [178, -38], [175, -42], [167, -46], [170, -43], [174, -39],
  ],
];

const WORLD_EDNA_MARKERS: WorldEdnaMarker[] = [
  {
    id: 'usgs',
    name: 'USGS eDNA Science',
    agency: 'U.S. Geological Survey',
    location: 'Reston, Virginia, USA',
    region: 'North America',
    lat: 38.96,
    lon: -77.36,
    coordsLabel: '38.96° N, 77.36° W',
    labelOffset: { dx: 10, dy: -12 },
    url: 'https://www.usgs.gov/mission-areas/ecosystems/edna',
    scope: 'Freshwater & Invasive Species Surveillance',
  },
  {
    id: 'noaa',
    name: 'NOAA Ocean DNA Explorer',
    agency: 'NOAA Omics Program',
    location: 'Monterey Bay & US Coastal Waters',
    region: 'North America / Pacific Ocean',
    lat: 36.6,
    lon: -121.89,
    coordsLabel: '36.60° N, 121.89° W',
    labelOffset: { dx: -10, dy: -12 },
    url: 'https://www.oceandnaexplorer.org/',
    scope: 'Marine eDNA Surveys & Omics',
  },
  {
    id: 'obis',
    name: 'OBIS (UNESCO-IOC)',
    agency: 'Ocean Biodiversity Information System',
    location: 'Ostend, Belgium (Global)',
    region: 'Europe & Global Oceans',
    lat: 51.23,
    lon: 2.92,
    coordsLabel: '51.23° N, 2.92° E',
    labelOffset: { dx: -10, dy: -12 },
    url: 'https://www.obis.org/',
    scope: 'Global Marine eDNA & Darwin Core',
  },
  {
    id: 'gbif',
    name: 'GBIF Global Network',
    agency: 'Global Biodiversity Information Facility',
    location: 'Copenhagen, Denmark (Global)',
    region: 'Europe & Global',
    lat: 55.68,
    lon: 12.57,
    coordsLabel: '55.68° N, 12.57° E',
    labelOffset: { dx: 10, dy: -16 },
    url: 'https://www.gbif.org/',
    scope: 'Global Species & Metabarcoding Records',
  },
  {
    id: 'cmlre',
    name: 'CMLRE & IndOBIS',
    agency: 'Ministry of Earth Sciences, Govt. of India',
    location: 'Kochi, Kerala, India',
    region: 'Indian Ocean & South Asia',
    lat: 9.93,
    lon: 76.27,
    coordsLabel: '9.93° N, 76.27° E',
    labelOffset: { dx: -12, dy: 16 },
    url: 'https://www.cmlre.gov.in/',
    scope: 'Marine Living Resources & IndOBIS Node',
  },
  {
    id: 'zsi-bsi',
    name: 'ZSI & BSI National Surveys',
    agency: 'MoEFCC, Govt. of India',
    location: 'Kolkata, West Bengal, India',
    region: 'South Asia',
    lat: 22.57,
    lon: 88.36,
    coordsLabel: '22.57° N, 88.36° E',
    labelOffset: { dx: 12, dy: -10 },
    url: 'https://zsi.gov.in/',
    scope: 'Faunal & Floral DNA Barcoding Inventories',
  },
];

export function GlobalEdnaMap() {
  const { preset, isDark } = useTheme();
  const [selected, setSelected] = useState<WorldEdnaMarker>(WORLD_EDNA_MARKERS[4]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const continentsPath = useMemo(() => pointsToSvgPath(CONTINENT_POLYGONS), []);
  const projectedMarkers = useMemo(
    () =>
      WORLD_EDNA_MARKERS.map((m) => ({
        ...m,
        ...projectCoords(m.lon, m.lat),
      })),
    []
  );

  const meridianLons = [-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150];
  const parallelLats = [-30, 0, 30, 60];

  const byId = useMemo(
    () => Object.fromEntries(projectedMarkers.map((m) => [m.id, m])),
    [projectedMarkers]
  );

  const greatCirclePaths = [
    [byId.noaa, byId.usgs],
    [byId.usgs, byId.obis],
    [byId.obis, byId.gbif],
    [byId.obis, byId.cmlre],
    [byId.cmlre, byId['zsi-bsi']],
  ];

  return (
    <div
      className={`rounded-2xl p-5 sm:p-6 border transition-colors ${
        isDark
          ? 'bg-[#0A1F3D]/80 border-white/10 shadow-xl shadow-black/25'
          : 'bg-white border-slate-200 shadow-xs'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${isDark ? 'text-[#21D4FD]' : 'text-[#0D9488]'}`}>
            <Globe2 className="w-3.5 h-3.5" />
            <span>Interactive Worldwide eDNA Network</span>
          </div>
          <h3 className={`font-display text-lg font-bold mt-0.5 ${isDark ? 'text-[#F5F8FC]' : 'text-[#0B1F3A]'}`}>
            Global Government &amp; Biodiversity Monitoring Hubs
          </h3>
        </div>
        <span className={`inline-flex items-center gap-1.5 text-xs font-mono ${isDark ? 'text-[#A9B7C9]' : 'text-slate-500'}`}>
          <Compass className="w-3.5 h-3.5 text-[#26C6A6]" />
          <span>Equirectangular WGS84 · Select any pinned hub</span>
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Realistic Scientific World Map SVG */}
        <div className={`lg:col-span-8 relative rounded-xl overflow-hidden border bg-[#030F21] ${isDark ? 'border-white/15' : 'border-slate-300'}`}>
          <svg
            viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
            className="w-full h-auto block select-none"
            role="img"
            aria-label="Equirectangular world map showing geographic locations of global eDNA biodiversity monitoring portals"
          >
            <defs>
              <radialGradient id="oceanBathymetry" cx="55%" cy="42%" r="72%">
                <stop offset="0%" stopColor="#0C325E" />
                <stop offset="55%" stopColor="#061D3B" />
                <stop offset="100%" stopColor="#020B18" />
              </radialGradient>
              <linearGradient id="landFill" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#1E4673" />
                <stop offset="100%" stopColor="#122E50" />
              </linearGradient>
              <filter id="coastalGlow" x="-4%" y="-4%" width="108%" height="108%">
                <feDropShadow dx="0" dy="0" stdDeviation="2.5" floodColor="#21D4FD" floodOpacity="0.22" />
              </filter>
            </defs>

            {/* Deep Ocean Bathymetry Backdrop */}
            <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#oceanBathymetry)" />

            {/* WGS84 Graticule (Meridians & Parallels) */}
            <g stroke="rgba(148, 197, 235, 0.1)" strokeWidth="0.75">
              {meridianLons.map((lon) => {
                const { x } = projectCoords(lon, 0);
                return <line key={`lon-${lon}`} x1={x} y1={0} x2={x} y2={MAP_HEIGHT} />;
              })}
              {parallelLats.map((lat) => {
                const { y } = projectCoords(0, lat);
                return (
                  <line
                    key={`lat-${lat}`}
                    x1={0}
                    y1={y}
                    x2={MAP_WIDTH}
                    y2={y}
                    strokeDasharray={lat === 0 ? '4 4' : undefined}
                    stroke={lat === 0 ? 'rgba(38, 198, 166, 0.28)' : 'rgba(148, 197, 235, 0.1)'}
                  />
                );
              })}
            </g>

            {/* Realistic Geographic Coastlines */}
            <path
              d={continentsPath}
              fill="url(#landFill)"
              stroke="#3B79B8"
              strokeWidth="1.05"
              strokeLinejoin="round"
              filter="url(#coastalGlow)"
            />

            {/* Animated Great-Circle Data Links */}
            <g fill="none">
              {greatCirclePaths.map(([a, b], idx) => {
                if (!a || !b) return null;
                const mx = (a.x + b.x) / 2;
                const my = Math.min(a.y, b.y) - Math.max(18, Math.abs(a.x - b.x) * 0.16);
                const isConnectedToSelected = a.id === selected.id || b.id === selected.id;
                return (
                  <path
                    key={`arc-${idx}`}
                    d={`M ${a.x},${a.y} Q ${mx},${my} ${b.x},${b.y}`}
                    stroke={isConnectedToSelected ? '#21D4FD' : preset.secondary}
                    strokeWidth={isConnectedToSelected ? '1.6' : '1.0'}
                    strokeDasharray="4 4"
                    opacity={isConnectedToSelected ? 0.78 : 0.32}
                  />
                );
              })}
            </g>

            {/* Dedicated Geographic Pins & Labels */}
            {projectedMarkers.map((m) => {
              const isSelected = selected.id === m.id;
              const isHovered = hoveredId === m.id;
              const active = isSelected || isHovered;
              const lx = m.x + (m.labelOffset?.dx ?? 10);
              const ly = m.y + (m.labelOffset?.dy ?? -12);
              const alignRight = (m.labelOffset?.dx ?? 10) < 0;

              return (
                <g
                  key={m.id}
                  onClick={() => setSelected(m)}
                  onMouseEnter={() => setHoveredId(m.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  aria-label={`${m.name} (${m.location}, ${m.coordsLabel})`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelected(m);
                    }
                  }}
                >
                  {/* Radar pulse ring on selected hub */}
                  {isSelected && (
                    <motion.circle
                      cx={m.x}
                      cy={m.y}
                      r={16}
                      fill="none"
                      stroke="#21D4FD"
                      strokeWidth="1.5"
                      initial={{ scale: 0.65, opacity: 0.85 }}
                      animate={{ scale: [0.7, 1.55, 0.7], opacity: [0.8, 0.1, 0.8] }}
                      transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                    />
                  )}

                  {/* Precision crosshair & leader line */}
                  <line
                    x1={m.x}
                    y1={m.y}
                    x2={lx}
                    y2={ly}
                    stroke={active ? '#21D4FD' : 'rgba(165, 243, 252, 0.45)'}
                    strokeWidth={active ? '1.2' : '0.8'}
                  />

                  {/* Outer pin ring + glowing center */}
                  <circle
                    cx={m.x}
                    cy={m.y}
                    r={active ? 7 : 5}
                    fill={isSelected ? '#26C6A6' : '#0877C9'}
                    stroke="#E0FBFF"
                    strokeWidth={active ? '2' : '1.4'}
                  />
                  <circle
                    cx={m.x}
                    cy={m.y}
                    r={2}
                    fill="#FFFFFF"
                  />

                  {/* Dedicated Hub Tag */}
                  <g transform={`translate(${lx}, ${ly})`}>
                    <rect
                      x={alignRight ? -56 : 0}
                      y={-9}
                      width={56}
                      height={16}
                      rx={4}
                      fill={isSelected ? '#0877C9' : 'rgba(3, 15, 33, 0.88)'}
                      stroke={active ? '#21D4FD' : 'rgba(148, 197, 235, 0.35)'}
                      strokeWidth="0.85"
                    />
                    <text
                      x={alignRight ? -28 : 28}
                      y={2}
                      textAnchor="middle"
                      fill="#F5F8FC"
                      fontSize="8.5"
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight="600"
                    >
                      {m.id.toUpperCase()}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Hub Details Card */}
        <div
          className={`lg:col-span-4 rounded-xl p-5 border flex flex-col justify-between ${
            isDark ? 'bg-[#061426]/90 border-white/10' : 'bg-[#F8FAF9] border-slate-200'
          }`}
        >
          <div>
            <div
              className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold border px-2.5 py-1 rounded-full mb-3 ${
                isDark
                  ? 'text-[#26C6A6] bg-[#0A1F3D] border-white/15'
                  : 'text-[#115E3B] bg-white border-slate-200'
              }`}
            >
              <MapPin className="w-3 h-3" />
              <span>{selected.region}</span>
            </div>
            <h4 className={`font-display text-base font-bold ${isDark ? 'text-[#F5F8FC]' : 'text-[#0B1F3A]'}`}>
              {selected.name}
            </h4>
            <div className={`text-xs font-medium mt-0.5 ${isDark ? 'text-[#A9B7C9]' : 'text-slate-600'}`}>
              {selected.agency}
            </div>
            <div className={`text-xs font-mono mt-2 ${isDark ? 'text-[#21D4FD]' : 'text-[#0877C9]'}`}>
              {selected.location}
            </div>
            <div className={`text-[11px] font-mono mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              GPS: {selected.coordsLabel}
            </div>
            <p className={`text-xs leading-relaxed mt-3 pt-3 border-t ${isDark ? 'text-[#A9B7C9] border-white/10' : 'text-slate-600 border-slate-200'}`}>
              <span className={`font-semibold ${isDark ? 'text-[#F5F8FC]' : 'text-slate-800'}`}>Focus:</span> {selected.scope}
            </p>
          </div>

          <div className="mt-5 space-y-2.5">
            <a
              href={selected.url}
              target="_blank"
              rel="noopener noreferrer"
              style={{ backgroundColor: preset.primary }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white rounded-lg hover:opacity-90 transition-opacity"
            >
              <span>Open Official Portal</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <div className="flex flex-wrap gap-1.5">
              {WORLD_EDNA_MARKERS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelected(m)}
                  className={`px-2 py-1 text-[10px] font-mono rounded border transition-colors cursor-pointer ${
                    selected.id === m.id
                      ? isDark
                        ? 'bg-[#0877C9] text-white border-[#21D4FD]'
                        : 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                      : isDark
                      ? 'bg-[#0A1F3D] text-[#A9B7C9] border-white/15 hover:border-[#21D4FD]/50'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  {m.id.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
