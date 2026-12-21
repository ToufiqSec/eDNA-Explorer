import React, { useMemo, useState } from 'react';
import { Compass, ExternalLink, Globe2, MapPin } from 'lucide-react';
import { motion } from 'motion/react';
import { useTheme } from '../contexts/ThemeContext';
import worldEdnaBathymetry from '../assets/images/world_edna_bathymetry.jpg';

export interface WorldEdnaMarker {
  id: string;
  name: string;
  agency: string;
  location: string;
  region: string;
  coordsLabel: string;
  /** Exact pixel coordinates on 1000x562 (16:9) bathymetric world map */
  x: number;
  y: number;
  labelOffset: { dx: number; dy: number };
  url: string;
  scope: string;
}

const MAP_WIDTH = 1000;
const MAP_HEIGHT = 562;

const WORLD_EDNA_MARKERS: WorldEdnaMarker[] = [
  {
    id: 'usgs',
    name: 'USGS eDNA Science',
    agency: 'U.S. Geological Survey',
    location: 'Reston, Virginia, USA',
    region: 'North America',
    coordsLabel: '38.96° N, 77.36° W',
    x: 278,
    y: 225,
    labelOffset: { dx: 12, dy: -12 },
    url: 'https://www.usgs.gov/mission-areas/ecosystems/edna',
    scope: 'Freshwater & Invasive Species Surveillance',
  },
  {
    id: 'noaa',
    name: 'NOAA Ocean DNA Explorer',
    agency: 'NOAA Omics Program',
    location: 'Monterey Bay & US Coastal Waters',
    region: 'North America / Pacific Ocean',
    coordsLabel: '36.60° N, 121.89° W',
    x: 162,
    y: 232,
    labelOffset: { dx: -12, dy: -12 },
    url: 'https://www.oceandnaexplorer.org/',
    scope: 'Marine eDNA Surveys & Omics',
  },
  {
    id: 'obis',
    name: 'OBIS (UNESCO-IOC)',
    agency: 'Ocean Biodiversity Information System',
    location: 'Ostend, Belgium (Global)',
    region: 'Europe & Global Oceans',
    coordsLabel: '51.23° N, 2.92° E',
    x: 518,
    y: 188,
    labelOffset: { dx: -12, dy: 16 },
    url: 'https://www.obis.org/',
    scope: 'Global Marine eDNA & Darwin Core',
  },
  {
    id: 'gbif',
    name: 'GBIF Global Network',
    agency: 'Global Biodiversity Information Facility',
    location: 'Copenhagen, Denmark (Global)',
    region: 'Europe & Global',
    coordsLabel: '55.68° N, 12.57° E',
    x: 542,
    y: 168,
    labelOffset: { dx: 12, dy: -14 },
    url: 'https://www.gbif.org/',
    scope: 'Global Species & Metabarcoding Records',
  },
  {
    id: 'cmlre',
    name: 'CMLRE & IndOBIS',
    agency: 'Ministry of Earth Sciences, Govt. of India',
    location: 'Kochi, Kerala, India',
    region: 'Indian Ocean & South Asia',
    coordsLabel: '9.93° N, 76.27° E',
    x: 718,
    y: 318,
    labelOffset: { dx: -12, dy: 18 },
    url: 'https://www.cmlre.gov.in/',
    scope: 'Marine Living Resources & IndOBIS Node',
  },
  {
    id: 'zsi-bsi',
    name: 'ZSI & BSI National Surveys',
    agency: 'MoEFCC, Govt. of India',
    location: 'Kolkata, West Bengal, India',
    region: 'South Asia',
    coordsLabel: '22.57° N, 88.36° E',
    x: 745,
    y: 282,
    labelOffset: { dx: 12, dy: -12 },
    url: 'https://zsi.gov.in/',
    scope: 'Faunal & Floral DNA Barcoding Inventories',
  },
];

export function GlobalEdnaMap() {
  const { preset, isDark } = useTheme();
  const [selected, setSelected] = useState<WorldEdnaMarker>(WORLD_EDNA_MARKERS[4]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const byId = useMemo(
    () => Object.fromEntries(WORLD_EDNA_MARKERS.map((m) => [m.id, m])),
    []
  );

  const greatCirclePaths = [
    [byId.noaa, byId.usgs],
    [byId.usgs, byId.obis],
    [byId.obis, byId.gbif],
    [byId.obis, byId.cmlre],
    [byId.cmlre, byId['zsi-bsi']],
  ];

  const activeHub = (hoveredId && byId[hoveredId]) || selected;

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
          <span>Bathymetric WGS84 · Select any pinned hub</span>
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Realistic Bathymetric World Map */}
        <div
          className={`lg:col-span-8 relative rounded-xl overflow-hidden border bg-[#030F21] ${
            isDark ? 'border-white/15' : 'border-slate-300'
          }`}
        >
          {/* Floating Live Telemetry Pill */}
          <div className="pointer-events-none absolute left-3 top-3 z-10 inline-flex items-center gap-2 rounded-lg bg-[#030F21]/80 backdrop-blur-md border border-[#21D4FD]/30 px-2.5 py-1 text-[10px] font-mono text-[#E0FBFF]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#26C6A6] animate-pulse" />
            <span className="font-semibold text-[#21D4FD]">{activeHub.id.toUpperCase()}</span>
            <span className="text-slate-300 hidden sm:inline">· {activeHub.coordsLabel}</span>
          </div>

          <svg
            viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
            className="w-full h-auto block select-none"
            role="img"
            aria-label="Realistic bathymetric world map showing geographic locations of global eDNA biodiversity monitoring portals"
          >
            {/* Satellite Oceanographic Bathymetry Layer */}
            <image
              href={worldEdnaBathymetry}
              x="0"
              y="0"
              width={MAP_WIDTH}
              height={MAP_HEIGHT}
              preserveAspectRatio="none"
            />

            {/* Subtle Graticule Overlay */}
            <g stroke="rgba(148, 197, 235, 0.1)" strokeWidth="0.7">
              {[166, 333, 500, 666, 833].map((x) => (
                <line key={`mx-${x}`} x1={x} y1={0} x2={x} y2={MAP_HEIGHT} />
              ))}
              {[140, 281, 422].map((y, idx) => (
                <line
                  key={`my-${y}`}
                  x1={0}
                  y1={y}
                  x2={MAP_WIDTH}
                  y2={y}
                  strokeDasharray={idx === 1 ? '4 4' : undefined}
                  stroke={idx === 1 ? 'rgba(38, 198, 166, 0.24)' : 'rgba(148, 197, 235, 0.1)'}
                />
              ))}
            </g>

            {/* Animated Great-Circle Data Links */}
            <g fill="none">
              {greatCirclePaths.map(([a, b], idx) => {
                if (!a || !b) return null;
                const mx = (a.x + b.x) / 2;
                const my = Math.min(a.y, b.y) - Math.max(20, Math.abs(a.x - b.x) * 0.18);
                const isConnected = a.id === selected.id || b.id === selected.id;
                return (
                  <path
                    key={`arc-${idx}`}
                    d={`M ${a.x},${a.y} Q ${mx},${my} ${b.x},${b.y}`}
                    stroke={isConnected ? '#21D4FD' : preset.secondary}
                    strokeWidth={isConnected ? '1.8' : '1.1'}
                    strokeDasharray="5 4"
                    opacity={isConnected ? 0.9 : 0.42}
                  />
                );
              })}
            </g>

            {/* Dedicated Geographic Pins & Labels */}
            {WORLD_EDNA_MARKERS.map((m) => {
              const isSelected = selected.id === m.id;
              const isHovered = hoveredId === m.id;
              const active = isSelected || isHovered;
              const lx = m.x + m.labelOffset.dx;
              const ly = m.y + m.labelOffset.dy;
              const alignRight = m.labelOffset.dx < 0;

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
                  {isSelected && (
                    <motion.circle
                      cx={m.x}
                      cy={m.y}
                      r={18}
                      fill="none"
                      stroke="#21D4FD"
                      strokeWidth="1.6"
                      initial={{ scale: 0.65, opacity: 0.9 }}
                      animate={{ scale: [0.7, 1.6, 0.7], opacity: [0.85, 0.1, 0.85] }}
                      transition={{ duration: 2.3, repeat: Infinity, ease: 'easeInOut' }}
                    />
                  )}

                  {/* Precision leader line */}
                  <line
                    x1={m.x}
                    y1={m.y}
                    x2={lx}
                    y2={ly}
                    stroke={active ? '#21D4FD' : 'rgba(200, 246, 255, 0.6)'}
                    strokeWidth={active ? '1.3' : '0.9'}
                  />

                  {/* Glowing GPS pin */}
                  <circle
                    cx={m.x}
                    cy={m.y}
                    r={active ? 7.5 : 5.5}
                    fill={isSelected ? '#26C6A6' : '#0877C9'}
                    stroke="#FFFFFF"
                    strokeWidth={active ? '2.2' : '1.5'}
                  />
                  <circle cx={m.x} cy={m.y} r={2.2} fill="#FFFFFF" />

                  {/* Dedicated Hub Tag */}
                  <g transform={`translate(${lx}, ${ly})`}>
                    <rect
                      x={alignRight ? -58 : 0}
                      y={-9}
                      width={58}
                      height={17}
                      rx={4}
                      fill={isSelected ? '#0877C9' : 'rgba(3, 15, 33, 0.9)'}
                      stroke={active ? '#21D4FD' : 'rgba(148, 197, 235, 0.45)'}
                      strokeWidth="0.9"
                    />
                    <text
                      x={alignRight ? -29 : 29}
                      y={2.5}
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
