import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Compass,
  Database,
  Dna,
  ExternalLink,
  Globe2,
  Layers,
  Menu,
  Microscope,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { DnaBackgroundAnimation } from '../components/DnaBackgroundAnimation';
import { EdnaCinematicStory } from '../components/EdnaCinematicStory';
import { GlobalEdnaMap } from '../components/GlobalEdnaMap';
import { AnimatedCounter, Reveal } from '../components/MotionPrimitives';
import { ResilientImage } from '../components/ResilientImage';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { GOVT_EDNA_PORTALS } from '../data/govtEdnaPortals';
import { apiRequest } from '../services/apiClient';
import heroEdnaEcosystemImg from '../assets/images/hero_edna_photoreal.jpg';
import aboutFieldSamplingImg from '../assets/images/about_field_sampling_1795615833613.jpg';

interface LandingPageProps {
  onNavigate: (to: string) => void;
}

const FEATURE_CARDS = [
  {
    icon: Compass,
    title: 'Biodiversity Explorer',
    meta: 'Alpha-Diversity · Sites',
    description:
      'Analyze Species Richness, Shannon Diversity, Simpson Index, and Pielou Evenness across aquatic and terrestrial samples.',
    route: '/dashboard/biodiversity',
    section: 'biodiversity-db',
  },
  {
    icon: Database,
    title: 'Species Database',
    meta: 'NCBI · BOLD · OBIS · GBIF',
    description:
      'Search curated reference repositories and uploaded eDNA survey detections with accession and source traceability.',
    route: '/dashboard/datasets',
    section: 'biodiversity-db',
  },
  {
    icon: Layers,
    title: 'Taxonomy Explorer',
    meta: 'Kingdom → Species',
    description:
      'Browse interactive 8-rank taxonomic hierarchies while preserving transparent genus-level uncertainty labels.',
    route: '/dashboard/taxonomy',
    section: 'taxonomy-preview',
  },
  {
    icon: Dna,
    title: 'Environmental DNA Analysis',
    meta: 'FASTA · FASTQ · CSV · TSV',
    description:
      'Validate IUPAC nucleotide integrity, GC content, and Phred quality scores with marker-compatible database routing.',
    route: '/dashboard/analysis',
    section: 'research',
  },
  {
    icon: Globe2,
    title: 'Global Research Insights',
    meta: 'CMLRE · IndOBIS · NOAA · USGS',
    description:
      'Explore national and intergovernmental eDNA monitoring hubs, Darwin Core standards, and open biodiversity portals.',
    route: '/dashboard/visualisations',
    section: 'resources',
  },
  {
    icon: ShieldAlert,
    title: 'Conservation Monitoring',
    meta: 'IUCN Red List · ZSI',
    description:
      'Verify threatened and rare species detections directly against authoritative conservation registries with source attribution.',
    route: '/dashboard/reports',
    section: 'conservation',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Upload DNA Dataset',
    detail:
      'Submit FASTA, FASTQ, CSV, or TSV files alongside sample location, collection date, environmental source, and DNA marker metadata.',
  },
  {
    step: '02',
    title: 'Sequence Quality Control',
    detail:
      'Execute nucleotide integrity checks, GC content profiling, ambiguous base ratios, and Phred quality filtering.',
  },
  {
    step: '03',
    title: 'Reference Database Routing',
    detail:
      'Route queries strictly to marker-compatible repositories: BOLD Systems for COI, SILVA for 16S/18S, UNITE for ITS, or NCBI BLAST.',
  },
  {
    step: '04',
    title: 'Taxonomic Resolution',
    detail:
      'Inspect alignment identity, query coverage, E-values, and confidence status while preserving uncertain genus-level assignments.',
  },
  {
    step: '05',
    title: 'Biodiversity Assessment',
    detail:
      'Compute Species Richness, Shannon Diversity, Simpson Index, and Pielou Evenness across habitats and sampling dates.',
  },
  {
    step: '06',
    title: 'Scientific Reporting',
    detail:
      'Synthesize grounded ecological interpretations with Gemini AI and export structured PDF and CSV research reports.',
  },
];

const TAXONOMY_RANKS = [
  { rank: 'Kingdom', example: 'Animalia / Plantae / Fungi / Bacteria', note: 'Top-level biological kingdom' },
  { rank: 'Phylum', example: 'Chordata / Arthropoda / Proteobacteria', note: 'Major body-plan or clade grouping' },
  { rank: 'Class', example: 'Actinopterygii / Malacostraca', note: 'Taxonomic class within phylum' },
  { rank: 'Order', example: 'Perciformes / Decapoda', note: 'Lineage order level' },
  { rank: 'Family', example: 'Mugilidae / Penaeidae', note: 'Family-level ecological grouping' },
  { rank: 'Genus', example: 'Mugil / Penaeus', note: 'Preserved when species-level is uncertain' },
  { rank: 'Species', example: 'Mugil cephalus (Verified Match)', note: 'Assigned only at high identity & coverage' },
];

const MARKER_QUICK_INFO = [
  { code: 'COI', target: 'Metazoa & Fauna', databases: 'BOLD Systems · NCBI BLAST', section: 'biodiversity-db' },
  { code: '16S rRNA', target: 'Bacteria & Archaea', databases: 'SILVA · NCBI GenBank', section: 'biodiversity-db' },
  { code: '18S rRNA', target: 'Eukaryotic Plankton & Protists', databases: 'SILVA · NCBI GenBank', section: 'biodiversity-db' },
  { code: 'ITS', target: 'Fungi & Terrestrial Plants', databases: 'UNITE · NCBI GenBank', section: 'biodiversity-db' },
];

type PortalCategory = 'ALL' | 'INDIA' | 'GLOBAL' | 'US_FEDERAL';
type UpdateCategory = 'Government' | 'Global' | 'Endangered Species' | 'Research';

const REFERENCE_UPDATES: Array<{
  category: UpdateCategory;
  title: string;
  source: string;
  dateLabel: string;
  summary: string;
  url: string;
  isLiveConnected: boolean;
}> = [
  {
    category: 'Government',
    title: 'CMLRE & IndOBIS Marine Biodiversity Repository',
    source: 'Ministry of Earth Sciences, Govt. of India',
    dateLabel: 'Official Portal Reference',
    summary:
      'National marine living resource surveys and Indian Ocean species occurrence datasets. Live government feed API is not connected; follow the official portal for current releases.',
    url: 'https://www.cmlre.gov.in/',
    isLiveConnected: false,
  },
  {
    category: 'Government',
    title: 'Zoological & Botanical Surveys of India (ZSI / BSI)',
    source: 'MoEFCC, Govt. of India',
    dateLabel: 'Official Portal Reference',
    summary:
      'National faunal and floral taxonomic inventories, DNA barcoding reference collections, and regional biodiversity documentation.',
    url: 'https://zsi.gov.in/',
    isLiveConnected: false,
  },
  {
    category: 'Global',
    title: 'OBIS & GBIF Darwin Core eDNA Standards',
    source: 'UNESCO-IOC OBIS · GBIF',
    dateLabel: 'Official Portal Reference',
    summary:
      'Open-access global biodiversity networks supporting DNA-derived occurrence standards and marine/terrestrial metabarcoding datasets.',
    url: 'https://www.obis.org/',
    isLiveConnected: false,
  },
  {
    category: 'Endangered Species',
    title: 'Conservation Status Verification (IUCN Red List & ZSI)',
    source: 'IUCN Red List · ZSI India',
    dateLabel: 'Live Status API Not Connected',
    summary:
      'Species conservation categories (CR, EN, VU) must always be verified directly against authoritative IUCN Red List or ZSI records. No automated species-status claims are generated locally.',
    url: 'https://www.iucnredlist.org/',
    isLiveConnected: false,
  },
  {
    category: 'Research',
    title: 'Marker-Compatible Reference Alignments (NCBI, BOLD, SILVA, UNITE)',
    source: 'eDNA Explorer Pipeline',
    dateLabel: 'Active Platform Integration',
    summary:
      'Live NCBI BLAST (blastn) probing is active inside the Researcher Workspace alongside COI (BOLD), 16S/18S (SILVA), and ITS (UNITE) marker validation.',
    url: 'https://blast.ncbi.nlm.nih.gov/Blast.cgi',
    isLiveConnected: true,
  },
];

export function LandingPage({ onNavigate }: LandingPageProps) {
  const { user } = useAuth();
  const { isDark, preset } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [exploreDropdownOpen, setExploreDropdownOpen] = useState(false);

  const [heroSearch, setHeroSearch] = useState('');
  const [portalFilter, setPortalFilter] = useState<PortalCategory>('ALL');
  const [portalQuery, setPortalQuery] = useState('');
  const [updateTab, setUpdateTab] = useState<UpdateCategory>('Government');
  const [refDbCount, setRefDbCount] = useState<number>(5);

  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactInstitution, setContactInstitution] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactStatus, setContactStatus] = useState<'idle' | 'submitting' | 'sent' | 'error'>('idle');
  const [contactFeedback, setContactFeedback] = useState('');

  useEffect(() => {
    void apiRequest<{ referenceDatabases?: unknown[] }>('/api/config/public', {}, false)
      .then((res) => {
        if (Array.isArray(res.referenceDatabases) && res.referenceDatabases.length > 0) {
          setRefDbCount(res.referenceDatabases.length);
        }
      })
      .catch(() => {});
  }, []);

  const heroSuggestions = useMemo(() => {
    const q = heroSearch.trim().toLowerCase();
    if (!q) return [];
    const portalMatches = GOVT_EDNA_PORTALS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.agency.toLowerCase().includes(q) ||
        p.scope.toLowerCase().includes(q)
    ).map((p) => ({
      title: p.name,
      subtitle: `${p.agency} · ${p.scope}`,
      badge: p.tag,
      href: p.url,
      external: true as const,
    }));

    const markerMatches = MARKER_QUICK_INFO.filter(
      (m) =>
        m.code.toLowerCase().includes(q) ||
        m.target.toLowerCase().includes(q) ||
        m.databases.toLowerCase().includes(q)
    ).map((m) => ({
      title: `${m.code} Marker — ${m.target}`,
      subtitle: `Routed to ${m.databases}`,
      badge: 'DNA Marker',
      href: `#${m.section}`,
      external: false as const,
    }));

    return [...portalMatches, ...markerMatches].slice(0, 5);
  }, [heroSearch]);

  const filteredPortals = useMemo(() => {
    const q = portalQuery.trim().toLowerCase();
    return GOVT_EDNA_PORTALS.filter((p) => {
      const catMatch =
        portalFilter === 'ALL' ||
        (portalFilter === 'INDIA' &&
          (p.tag === 'Govt. of India' || p.tag === 'India Portal' || p.tag === 'MoEFCC')) ||
        (portalFilter === 'GLOBAL' &&
          (p.tag === 'Intergovernmental' || p.tag === 'Global Open Data')) ||
        (portalFilter === 'US_FEDERAL' && p.tag === 'US Federal');
      const textMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.agency.toLowerCase().includes(q) ||
        p.scope.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [portalFilter, portalQuery]);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = contactName.trim();
    const trimmedEmail = contactEmail.trim();
    const trimmedInstitution = contactInstitution.trim();
    const trimmedMessage = contactMessage.trim();

    if (trimmedName.length < 2 || !trimmedEmail.includes('@') || trimmedMessage.length < 10) {
      setContactStatus('error');
      setContactFeedback(
        'Please provide your name, a valid email address, and a message (at least 10 characters).'
      );
      return;
    }

    setContactStatus('submitting');
    setContactFeedback('');
    try {
      const res = await apiRequest<{ ok: boolean; message: string }>(
        '/api/contact',
        {
          method: 'POST',
          body: JSON.stringify({
            name: trimmedName,
            email: trimmedEmail,
            institution: trimmedInstitution,
            message: trimmedMessage,
          }),
        },
        false
      );
      setContactStatus('sent');
      setContactFeedback(res.message);
      setContactName('');
      setContactEmail('');
      setContactInstitution('');
      setContactMessage('');
    } catch (err) {
      setContactStatus('error');
      setContactFeedback(err instanceof Error ? err.message : 'Unable to send message.');
    }
  };

  const scrollToSection = (sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (target) {
      const headerOffset = sectionId === 'home' ? 0 : 64;
      const targetTop = target.getBoundingClientRect().top + window.scrollY - headerOffset;
      window.scrollTo({ top: Math.max(0, targetTop), behavior: 'auto' });
      window.history.replaceState(null, '', `#${sectionId}`);
    }
  };

  const handleMobileAnchorClick = (e: React.MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    setTimeout(() => scrollToSection(sectionId), 60);
  };

  // Theme-aware surface tokens (translucent so fixed underwater eDNA world shines through!)
  const pageBg = isDark ? 'bg-[#030e1c] text-[#F5F8FC]' : 'bg-[#D6EEF7] text-[#041222]';
  const sectionPrimary = isDark ? 'bg-[#041222]/45 border-slate-700/40 backdrop-blur-[2px]' : 'bg-transparent border-sky-300/40';
  const sectionSecondary = isDark ? 'bg-[#071b33]/50 border-slate-700/40 backdrop-blur-[4px]' : 'bg-white/10 border-white/25 backdrop-blur-[2px]';
  const cardSurface = isDark
    ? 'bg-[#071b33]/72 border-slate-600/40 text-[#F5F8FC] backdrop-blur-md'
    : 'bg-white/88 border-sky-200/90 text-[#041222] backdrop-blur-md shadow-sm';
  const cardSubtle = isDark
    ? 'bg-[#041222]/65 border-slate-600/40 text-[#F5F8FC] backdrop-blur-md'
    : 'bg-white/82 border-sky-200/80 text-[#041222] backdrop-blur-md shadow-xs';
  const headingText = isDark ? 'text-[#F5F8FC]' : 'text-[#041222]';
  const mutedText = isDark ? 'text-[#A9B7C9]' : 'text-slate-800';
  const accentCyan = isDark ? 'text-[#21D4FD]' : 'text-[#035899]';
  const accentTeal = isDark ? 'text-[#26C6A6]' : 'text-[#0F766E]';
  // High-contrast light typography for headings sitting directly over the deep ocean backdrop
  const onOceanHeading = 'text-[#F5F8FC] drop-shadow-[0_1px_10px_rgba(2,18,36,0.55)]';
  const onOceanMuted = 'text-[#E0F2FA] drop-shadow-[0_1px_8px_rgba(2,18,36,0.45)]';
  const onOceanEyebrow = 'text-[#5EEAD4] drop-shadow-[0_1px_6px_rgba(2,18,36,0.45)]';
  const inputSurface = isDark
    ? 'bg-[#061426]/80 border-slate-700 text-[#F5F8FC] placeholder:text-slate-400 backdrop-blur-md'
    : 'bg-white/90 border-sky-300/90 text-[#041222] placeholder:text-slate-600 backdrop-blur-md';

  return (
    <div id="home" className={`relative min-h-screen transition-colors duration-200 ${pageBg}`}>
      <DnaBackgroundAnimation />
      <div className="relative z-10">
      {/* Sticky Scientific Navigation Bar */}
      <header
        className={`sticky top-0 z-40 border-b ${
          isDark
            ? 'glass-nav-dark border-slate-800/80'
            : 'glass-nav-light border-slate-200/80'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className={`inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0 ${headingText}`}
          >
            <span
              className="w-8 h-8 rounded-lg text-white inline-flex items-center justify-center shadow-sm"
              style={{ background: 'linear-gradient(135deg, #0877C9, #26C6A6)' }}
            >
              <Dna className="w-4 h-4" />
            </span>
            <span>eDNA Explorer</span>
          </a>

          {/* Desktop Links */}
          <nav
            aria-label="Main navigation"
            className={`hidden lg:flex items-center gap-5 text-sm font-medium ${mutedText}`}
          >
            <a href="#home" className="hover:text-[#21D4FD] transition-colors whitespace-nowrap">
              Home
            </a>
            <a href="#about" className="hover:text-[#21D4FD] transition-colors whitespace-nowrap">
              About
            </a>
            <a
              href="#biodiversity-db"
              className="hover:text-[#21D4FD] transition-colors whitespace-nowrap"
            >
              Biodiversity Database
            </a>

            <div
              className="relative"
              onMouseEnter={() => setExploreDropdownOpen(true)}
              onMouseLeave={() => setExploreDropdownOpen(false)}
            >
              <button
                type="button"
                aria-expanded={exploreDropdownOpen}
                onClick={() => setExploreDropdownOpen((v) => !v)}
                className="inline-flex items-center gap-1 hover:text-[#21D4FD] transition-colors whitespace-nowrap cursor-pointer py-2"
              >
                <span>Explore</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    exploreDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {exploreDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.15 }}
                    className={`absolute left-0 top-full w-60 rounded-xl shadow-xl p-2 space-y-0.5 border ${cardSurface}`}
                  >
                    <a
                      href="#features"
                      onClick={() => setExploreDropdownOpen(false)}
                      className={`block px-3 py-2 rounded-lg text-xs ${
                        isDark ? 'hover:bg-white/5' : 'hover:bg-slate-100'
                      }`}
                    >
                      <div className="font-semibold">Platform Capabilities</div>
                      <div className="text-[11px] opacity-70">Explorer, QC &amp; diversity tools</div>
                    </a>
                    <a
                      href="#taxonomy-preview"
                      onClick={() => setExploreDropdownOpen(false)}
                      className={`block px-3 py-2 rounded-lg text-xs ${
                        isDark ? 'hover:bg-white/5' : 'hover:bg-slate-100'
                      }`}
                    >
                      <div className="font-semibold">Taxonomy Explorer</div>
                      <div className="text-[11px] opacity-70">Kingdom to Species hierarchy</div>
                    </a>
                    <a
                      href="#conservation"
                      onClick={() => setExploreDropdownOpen(false)}
                      className={`block px-3 py-2 rounded-lg text-xs ${
                        isDark ? 'hover:bg-white/5' : 'hover:bg-slate-100'
                      }`}
                    >
                      <div className="font-semibold">Conservation Monitoring</div>
                      <div className="text-[11px] opacity-70">IUCN &amp; ZSI verified references</div>
                    </a>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <a href="#research" className="hover:text-[#21D4FD] transition-colors whitespace-nowrap">
              Research
            </a>
            <a href="#resources" className="hover:text-[#21D4FD] transition-colors whitespace-nowrap">
              Resources
            </a>
            <a href="#contact" className="hover:text-[#21D4FD] transition-colors whitespace-nowrap">
              Contact
            </a>
          </nav>

          {/* Right Controls: Theme Toggle + Auth Actions */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <ThemeSwitcher />
            {user ? (
              <button
                type="button"
                onClick={() => onNavigate('/dashboard')}
                style={{ background: `linear-gradient(135deg, ${preset.primary}, #26C6A6)` }}
                className="px-4 py-2 text-xs font-semibold text-white rounded-lg hover:opacity-95 transition-opacity whitespace-nowrap cursor-pointer shadow-sm"
              >
                Open Dashboard
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                    isDark
                      ? 'border-slate-700 text-[#F5F8FC] hover:bg-white/5'
                      : 'border-slate-300 text-[#061426] hover:bg-slate-100'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/register')}
                  style={{ background: `linear-gradient(135deg, #0877C9, #26C6A6)` }}
                  className="px-4 py-2 text-xs font-semibold text-white rounded-lg hover:opacity-95 transition-opacity whitespace-nowrap cursor-pointer shadow-sm"
                >
                  Register
                </button>
              </>
            )}
          </div>

          <div className="flex lg:hidden items-center gap-2">
            <ThemeSwitcher />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              className={`p-2 rounded-lg ${isDark ? 'text-slate-200 hover:bg-white/10' : 'text-slate-700 hover:bg-slate-100'}`}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div
            id="mobile-nav-drawer"
            className={`lg:hidden border-t px-4 py-4 space-y-3 ${
              isDark ? 'bg-[#061426] border-slate-800' : 'bg-white border-slate-200'
            }`}
          >
            <div className={`flex flex-col space-y-2 text-sm font-medium ${mutedText}`}>
              <a href="#home" onClick={(e) => handleMobileAnchorClick(e, 'home')} className="py-1.5">
                Home
              </a>
              <a href="#about" onClick={(e) => handleMobileAnchorClick(e, 'about')} className="py-1.5">
                About
              </a>
              <a
                href="#biodiversity-db"
                onClick={(e) => handleMobileAnchorClick(e, 'biodiversity-db')}
                className="py-1.5"
              >
                Biodiversity Database
              </a>
              <a href="#features" onClick={(e) => handleMobileAnchorClick(e, 'features')} className="py-1.5">
                Explore
              </a>
              <a href="#research" onClick={(e) => handleMobileAnchorClick(e, 'research')} className="py-1.5">
                Research
              </a>
              <a href="#resources" onClick={(e) => handleMobileAnchorClick(e, 'resources')} className="py-1.5">
                Resources
              </a>
              <a href="#contact" onClick={(e) => handleMobileAnchorClick(e, 'contact')} className="py-1.5">
                Contact
              </a>
            </div>
            <div className="pt-2 border-t border-slate-700/30 flex flex-col gap-2">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigate('/dashboard');
                  }}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-[#0877C9] rounded-lg"
                >
                  Open Dashboard
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigate('/login');
                    }}
                    className={`w-full py-2.5 text-sm font-medium border rounded-lg ${
                      isDark ? 'border-slate-700 text-white' : 'border-slate-300 text-slate-800'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigate('/register');
                    }}
                    className="w-full py-2.5 text-sm font-semibold text-white bg-[#0877C9] rounded-lg"
                  >
                    Register
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Section over Full-Viewport Underwater eDNA World */}
      <section
        className={`relative overflow-hidden border-b bg-transparent ${
          isDark ? 'border-slate-800/50' : 'border-sky-300/40'
        }`}
      >
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <div
                className={`inline-flex items-center gap-2 self-start px-3 py-1 rounded-full border text-xs font-medium mb-4 ${
                  isDark
                    ? 'bg-[#0A1F3D]/90 border-[#21D4FD]/30 text-[#21D4FD]'
                    : 'bg-white/92 border-[#035899]/30 text-[#035899]'
                }`}
              >
                <Sparkles className={`w-3.5 h-3.5 ${accentTeal}`} />
                <span>Environmental Genomics · Taxonomy · Biodiversity Analytics</span>
              </div>

              <h1
                className="font-display font-bold tracking-tight leading-[1.08] mb-5 text-[#F5F8FC]"
                style={{
                  fontSize: 'clamp(2.2rem, 4.1vw, 3.5rem)',
                  textWrap: 'balance',
                  filter: isDark ? 'none' : 'drop-shadow(0 2px 12px rgba(2, 18, 36, 0.45))',
                }}
              >
                Explore the Hidden World of{' '}
                <span
                  className="bg-clip-text text-transparent"
                  style={{
                    backgroundImage: 'linear-gradient(120deg, #5CE1FF, #4EE8C8)',
                  }}
                >
                  Biodiversity
                </span>
              </h1>

              <p
                className="text-base sm:text-lg leading-relaxed max-w-xl mb-6 text-[#E4F2F9]"
                style={{ textShadow: isDark ? 'none' : '0 1px 10px rgba(2, 18, 36, 0.55)' }}
              >
                Discover, analyze, and understand biodiversity through Environmental DNA, advanced
                taxonomy, and scientific research data.
              </p>

              {/* Species & Taxonomy Search Bar */}
              <div className="relative max-w-xl mb-6">
                <div className="relative">
                  <Search
                    className={`w-4 h-4 z-10 pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 ${
                      isDark ? 'text-[#A9B7C9]' : 'text-slate-600'
                    }`}
                  />
                  <input
                    type="search"
                    value={heroSearch}
                    onChange={(e) => setHeroSearch(e.target.value)}
                    aria-label="Search species markers, taxonomy, or government portals"
                    placeholder="Search markers (COI, 16S, ITS) or portals (CMLRE, ZSI, OBIS)..."
                    className={`w-full pl-10 pr-4 py-3 text-sm border rounded-xl shadow-xs focus:outline-none focus:ring-2 focus:ring-[#21D4FD]/30 focus:border-[#0877C9] ${inputSurface}`}
                  />
                </div>
                {heroSuggestions.length > 0 && (
                  <div
                    className={`absolute left-0 right-0 top-full mt-1.5 z-30 border rounded-xl shadow-xl divide-y overflow-hidden ${
                      isDark
                        ? 'bg-[#0A1F3D] border-slate-700 divide-slate-800'
                        : 'bg-white border-slate-200 divide-slate-100'
                    }`}
                  >
                    {heroSuggestions.map((item) =>
                      item.external ? (
                        <a
                          key={item.title}
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setHeroSearch('')}
                          className={`flex items-center justify-between gap-3 px-4 py-2.5 transition-colors ${
                            isDark ? 'hover:bg-white/5' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className={`text-xs font-semibold truncate ${headingText}`}>
                              {item.title}
                            </div>
                            <div className={`text-[11px] truncate ${mutedText}`}>{item.subtitle}</div>
                          </div>
                          <span className="text-[10px] font-mono font-semibold text-[#26C6A6] bg-[#26C6A6]/10 px-2 py-0.5 rounded shrink-0">
                            {item.badge}
                          </span>
                        </a>
                      ) : (
                        <button
                          key={item.title}
                          type="button"
                          onClick={() => {
                            setHeroSearch('');
                            scrollToSection(item.href.replace('#', ''));
                          }}
                          className={`w-full text-left flex items-center justify-between gap-3 px-4 py-2.5 transition-colors cursor-pointer ${
                            isDark ? 'hover:bg-white/5' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className={`text-xs font-semibold truncate ${headingText}`}>
                              {item.title}
                            </div>
                            <div className={`text-[11px] truncate ${mutedText}`}>{item.subtitle}</div>
                          </div>
                          <span className="text-[10px] font-mono font-semibold text-[#21D4FD] bg-[#0877C9]/20 px-2 py-0.5 rounded shrink-0">
                            {item.badge}
                          </span>
                        </button>
                      )
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onNavigate(user ? '/dashboard/taxonomy' : '/register')}
                  style={{ background: 'linear-gradient(135deg, #0877C9, #26C6A6)' }}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white rounded-xl hover:opacity-95 transition-opacity shadow-sm whitespace-nowrap cursor-pointer"
                >
                  <span>Explore Biodiversity</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#research"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('research');
                  }}
                  className={`inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold border rounded-xl transition-colors whitespace-nowrap ${
                    isDark
                      ? 'bg-[#0A1F3D]/80 border-slate-700 text-[#F5F8FC] hover:border-[#21D4FD]/60'
                      : 'bg-white border-slate-300 text-[#061426] hover:border-[#0877C9]'
                  }`}
                >
                  <Microscope className="w-4 h-4 text-[#21D4FD]" />
                  <span>Discover Research</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 relative">
              <div
                className={`relative h-full min-h-[290px] rounded-2xl overflow-hidden border shadow-xl ${
                  isDark ? 'border-slate-700/80 bg-[#0A1F3D]' : 'border-slate-200 bg-white'
                }`}
              >
                <EdnaCinematicStory fallbackImageSrc={heroEdnaEcosystemImg} />
              </div>
            </div>
          </div>

          {/* Verified Platform Metrics Strip */}
          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-8 border-t border-slate-500/20">
            <div className={`border border-t-4 border-t-[#21D4FD] rounded-xl p-4 ${cardSurface}`}>
              <div className={`text-xs ${mutedText}`}>Verified Govt &amp; Global Portals</div>
              <div className={`mt-1 font-display text-2xl font-bold ${headingText}`}>
                <AnimatedCounter value={GOVT_EDNA_PORTALS.length} />
              </div>
              <div className={`mt-0.5 font-mono text-[11px] font-medium ${accentCyan}`}>
                CMLRE · IndOBIS · ZSI · BSI · OBIS
              </div>
            </div>
            <div className={`border border-t-4 border-t-[#26C6A6] rounded-xl p-4 ${cardSurface}`}>
              <div className={`text-xs ${mutedText}`}>Reference Genetic Databases</div>
              <div className={`mt-1 font-display text-2xl font-bold ${headingText}`}>
                <AnimatedCounter value={refDbCount} />
              </div>
              <div className={`mt-0.5 font-mono text-[11px] font-medium ${accentTeal}`}>
                NCBI · BOLD · SILVA · UNITE
              </div>
            </div>
            <div className={`border border-t-4 border-t-[#0877C9] rounded-xl p-4 ${cardSurface}`}>
              <div className={`text-xs ${mutedText}`}>Supported DNA Markers</div>
              <div className={`mt-1 font-display text-2xl font-bold ${headingText}`}>
                <AnimatedCounter value={4} />
              </div>
              <div className={`mt-0.5 font-mono text-[11px] font-medium ${isDark ? 'text-[#38BDF8]' : 'text-[#035899]'}`}>
                16S · 18S · COI · ITS
              </div>
            </div>
            <div className={`border border-t-4 border-t-[#26C6A6] rounded-xl p-4 ${cardSurface}`}>
              <div className={`text-xs ${mutedText}`}>Validated Input Formats</div>
              <div className={`mt-1 font-display text-2xl font-bold ${headingText}`}>
                <AnimatedCounter value={6} />
              </div>
              <div className={`mt-0.5 font-mono text-[11px] font-medium ${accentTeal}`}>
                FASTA · FA · FASTQ · FQ · CSV · TSV
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6 Interactive Platform Feature Cards */}
      <section id="features" className={`scroll-mt-16 py-16 lg:py-20 border-b ${sectionSecondary}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="max-w-3xl mb-10">
            <p className="text-xs font-semibold uppercase tracking-wider mb-2 text-[#5EEAD4]">
              Platform Capabilities
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F5F8FC]">
              Built for empirical transparency and scientific rigor
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURE_CARDS.map((card, idx) => {
              const Icon = card.icon;
              return (
                <Reveal
                  key={card.title}
                  delay={idx * 0.04}
                  className={`border rounded-xl p-6 flex flex-col justify-between hover:border-[#21D4FD]/60 transition-all ${cardSubtle}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`w-10 h-10 rounded-lg border inline-flex items-center justify-center ${
                          isDark
                            ? 'bg-[#0A1F3D] border-slate-700 text-[#21D4FD]'
                            : 'bg-white border-slate-200 text-[#0877C9]'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className={`text-[11px] font-mono ${mutedText}`}>{card.meta}</span>
                    </div>
                    <h3 className={`font-display text-base font-bold mb-1.5 ${headingText}`}>
                      {card.title}
                    </h3>
                    <p className={`text-sm leading-relaxed ${mutedText}`}>{card.description}</p>
                  </div>
                  <div className="mt-5 pt-3 border-t border-slate-500/20 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() =>
                        user ? onNavigate(card.route) : scrollToSection(card.section)
                      }
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold hover:underline cursor-pointer ${accentCyan}`}
                    >
                      <span>{user ? 'Open in Workspace' : 'Explore Section'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* About Environmental DNA & Taxonomy */}
      <section id="about" className={`scroll-mt-16 py-16 lg:py-20 border-b ${sectionPrimary}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <Reveal className="lg:col-span-6 space-y-4">
              <p className={`text-xs font-semibold uppercase tracking-wider ${onOceanEyebrow}`}>
                About Platform · Problem Statement 25042
              </p>
              <h2 className={`font-display text-3xl sm:text-4xl font-bold tracking-tight ${onOceanHeading}`}>
                Non-invasive biodiversity intelligence from trace DNA
              </h2>
              <p className={`text-sm sm:text-base leading-relaxed ${onOceanMuted}`}>
                Environmental DNA (eDNA) consists of genetic material shed by organisms into water,
                soil, sediment, and air. Analyzing eDNA lets researchers monitor biodiversity
                without capturing or disturbing habitats.
              </p>
              <p className={`text-sm sm:text-base leading-relaxed ${onOceanMuted}`}>
                Accurate taxonomic classification connects raw sequences to verified reference
                databases while preserving honest uncertainty when matches only resolve to genus
                level.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3">
                <div className={`p-4 rounded-xl border ${cardSurface}`}>
                  <ShieldCheck className={`w-5 h-5 mb-2 ${accentTeal}`} />
                  <div className={`text-sm font-semibold ${headingText}`}>Verified Provenance</div>
                  <div className={`text-xs mt-1 ${mutedText}`}>
                    Simulated demo datasets are strictly separated from real laboratory uploads.
                  </div>
                </div>
                <div className={`p-4 rounded-xl border ${cardSurface}`}>
                  <BarChart3 className={`w-5 h-5 mb-2 ${accentCyan}`} />
                  <div className={`text-sm font-semibold ${headingText}`}>Ecological Indices</div>
                  <div className={`text-xs mt-1 ${mutedText}`}>
                    Richness, Shannon, Simpson, and Pielou indices calculated from real counts.
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal className="lg:col-span-6">
              <div
                className={`rounded-2xl overflow-hidden border shadow-md ${
                  isDark ? 'border-slate-700 bg-[#0A1F3D]' : 'border-slate-200 bg-white'
                }`}
              >
                <ResilientImage
                  src={aboutFieldSamplingImg}
                  alt="Environmental biologist collecting river water eDNA filtration sample in forest watershed"
                  fallbackTitle="Field eDNA Water Filtration"
                  loading="lazy"
                  className="w-full h-72 sm:h-80 object-cover"
                />
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Biodiversity Database & Taxonomy Explorer Preview */}
      <section id="biodiversity-db" className={`scroll-mt-16 py-16 lg:py-20 border-b ${sectionSecondary}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className={`text-xs font-semibold uppercase tracking-wider mb-2 ${onOceanEyebrow}`}>
                Biodiversity Database &amp; Taxonomy Explorer
              </p>
              <h2 className={`font-display text-3xl font-bold tracking-tight ${onOceanHeading}`}>
                Marker-compatible repositories &amp; 8-rank taxonomy
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(user ? '/dashboard/taxonomy' : '/login')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0877C9] rounded-lg hover:opacity-95 cursor-pointer self-start"
            >
              <span>{user ? 'Open Taxonomy Explorer' : 'Sign In to Query Workspace'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {MARKER_QUICK_INFO.map((m) => (
              <div key={m.code} className={`border rounded-xl p-5 ${cardSubtle}`}>
                <div className={`font-mono text-xs font-bold mb-1 ${accentCyan}`}>{m.code}</div>
                <div className={`font-display text-sm font-bold mb-1 ${headingText}`}>{m.target}</div>
                <div className={`text-xs ${mutedText}`}>{m.databases}</div>
              </div>
            ))}
          </div>

          {/* Interactive Taxonomy Hierarchy Reference */}
          <div id="taxonomy-preview" className={`scroll-mt-16 border rounded-2xl p-6 ${cardSubtle}`}>
            <h3 className={`font-display text-base font-bold mb-1 ${headingText}`}>
              Taxonomic Classification Hierarchy (Kingdom → Species)
            </h3>
            <p className={`text-xs mb-4 ${mutedText}`}>
              Every resolved sequence in eDNA Explorer maps cleanly across standard biological ranks.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {TAXONOMY_RANKS.map((item) => (
                <div key={item.rank} className={`border rounded-xl p-3.5 ${cardSurface}`}>
                  <div className={`text-[11px] font-mono font-bold ${accentTeal}`}>{item.rank}</div>
                  <div className={`text-xs font-semibold mt-1 ${headingText}`}>{item.example}</div>
                  <div className={`text-[11px] mt-1 ${mutedText}`}>{item.note}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Research Pipeline & Conservation Monitoring */}
      <section id="research" className={`scroll-mt-16 py-16 lg:py-20 border-b ${sectionPrimary}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div>
            <p className={`text-xs font-semibold uppercase tracking-wider mb-2 ${onOceanEyebrow}`}>
              Research Pipeline
            </p>
            <h2 className={`font-display text-3xl sm:text-4xl font-bold tracking-tight ${onOceanHeading}`}>
              Six-stage sequence validation &amp; analysis workflow
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {WORKFLOW_STEPS.map((item, idx) => (
              <Reveal
                key={item.step}
                delay={idx * 0.04}
                className={`border rounded-xl p-6 ${cardSurface}`}
              >
                <span className={`inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#0877C9]/20 font-mono text-xs font-bold mb-4 ${accentCyan}`}>
                  {item.step}
                </span>
                <h3 className={`font-display text-base font-bold mb-2 ${headingText}`}>
                  {item.title}
                </h3>
                <p className={`text-sm leading-relaxed ${mutedText}`}>{item.detail}</p>
              </Reveal>
            ))}
          </div>

          {/* Conservation Section */}
          <div id="conservation" className={`scroll-mt-16 border rounded-2xl p-6 ${cardSurface}`}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="max-w-2xl">
                <div className={`inline-flex items-center gap-1.5 text-xs font-semibold mb-1 ${accentTeal}`}>
                  <ShieldAlert className="w-4 h-4" />
                  <span>Conservation &amp; Threatened Species Verification</span>
                </div>
                <h3 className={`font-display text-xl font-bold ${headingText}`}>
                  Authoritative IUCN Red List &amp; ZSI Attribution
                </h3>
                <p className={`text-xs sm:text-sm mt-1.5 leading-relaxed ${mutedText}`}>
                  Live automated conservation-status feeds are not connected yet. To avoid
                  unverified claims, every species record in the workspace provides direct lookups to
                  IUCN Red List, GBIF, OBIS, and ZSI with source attribution.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5 shrink-0">
                <a
                  href="https://www.iucnredlist.org/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0877C9] rounded-lg hover:opacity-90"
                >
                  <span>IUCN Red List</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href="https://zsi.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border rounded-lg ${
                    isDark
                      ? 'border-slate-700 text-[#F5F8FC] hover:bg-white/5'
                      : 'border-slate-300 text-[#061426] hover:bg-slate-50'
                  }`}
                >
                  <span>ZSI India</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Resources, Global eDNA Map, Govt Data Portals & Updates */}
      <section id="resources" className={`scroll-mt-16 py-16 lg:py-20 border-b ${sectionSecondary}`}>
        <div id="govt-data" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            <div className="max-w-2xl">
              <p className={`text-xs font-semibold uppercase tracking-wider mb-2 ${onOceanEyebrow}`}>
                Resources · Official Government &amp; Public Data
              </p>
              <h2 className={`font-display text-3xl sm:text-4xl font-bold tracking-tight mb-3 ${onOceanHeading}`}>
                Government &amp; Global eDNA Biodiversity Portals
              </h2>
              <p className={`text-sm sm:text-base leading-relaxed ${onOceanMuted}`}>
                Verified national and intergovernmental portals supporting Indian marine and
                terrestrial biodiversity inventories, Darwin Core eDNA standards, and open
                reference datasets.
              </p>
            </div>

            <div className="relative w-full lg:w-64">
              <Search
                className={`w-4 h-4 z-10 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${
                  isDark ? 'text-[#A9B7C9]' : 'text-slate-600'
                }`}
              />
              <input
                type="search"
                value={portalQuery}
                onChange={(e) => setPortalQuery(e.target.value)}
                aria-label="Filter government eDNA portals"
                placeholder="Filter portals..."
                className={`w-full pl-9 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#21D4FD]/30 ${inputSurface}`}
              />
            </div>
          </div>

          {/* Interactive Worldwide eDNA Mapping System */}
          <div className="mb-8">
            <GlobalEdnaMap />
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-2 mb-6">
            {(
              [
                { id: 'ALL', label: 'All Official Portals' },
                { id: 'INDIA', label: 'India · MoEFCC & CMLRE' },
                { id: 'GLOBAL', label: 'Global · OBIS & GBIF' },
                { id: 'US_FEDERAL', label: 'US Federal · NOAA & USGS' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPortalFilter(tab.id)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-full border transition-colors cursor-pointer ${
                  portalFilter === tab.id
                    ? 'bg-[#0877C9] text-white border-[#0877C9]'
                    : isDark
                      ? 'bg-[#061426] text-[#A9B7C9] border-slate-700 hover:border-[#21D4FD]/50'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-[#0877C9]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filteredPortals.length === 0 ? (
            <div className={`border rounded-xl p-10 text-center text-sm ${cardSubtle} ${mutedText}`}>
              No government or public eDNA portals match your current filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredPortals.map((portal) => (
                <a
                  key={portal.name}
                  href={portal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`group border rounded-xl p-5 flex flex-col justify-between hover:border-[#21D4FD]/60 transition-all ${cardSubtle}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className={`inline-flex items-center gap-1 text-[11px] font-mono font-semibold bg-[#26C6A6]/10 px-2 py-0.5 rounded ${accentTeal}`}>
                        <Globe2 className="w-3 h-3" />
                        {portal.tag}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 opacity-50 group-hover:opacity-100 group-hover:text-[#21D4FD] shrink-0" />
                    </div>
                    <h3 className={`font-display text-sm font-bold mb-1 ${headingText}`}>
                      {portal.name}
                    </h3>
                    <div className={`text-[11px] font-medium mb-2 ${mutedText}`}>
                      {portal.agency}
                    </div>
                    <p className={`text-xs leading-relaxed ${mutedText}`}>{portal.description}</p>
                  </div>
                  <div className={`mt-4 pt-3 border-t border-slate-500/20 text-[11px] font-mono ${mutedText}`}>
                    {portal.scope}
                  </div>
                </a>
              ))}
            </div>
          )}

          {/* Categorized Updates & Reference Directory */}
          <div id="updates" className={`scroll-mt-16 mt-12 border rounded-2xl p-6 ${cardSubtle}`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
              <div>
                <h3 className={`font-display text-lg font-bold ${headingText}`}>
                  Scientific Updates &amp; Source Directory
                </h3>
                <p className={`text-xs mt-0.5 ${mutedText}`}>
                  Organized by official source category. Unconnected live feeds are clearly labeled.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['Government', 'Global', 'Endangered Species', 'Research'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setUpdateTab(cat)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      updateTab === cat
                        ? 'bg-[#0877C9] text-white border-[#0877C9]'
                        : isDark
                          ? 'bg-[#0A1F3D] text-[#A9B7C9] border-slate-700 hover:border-[#21D4FD]/50'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-[#0877C9]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {REFERENCE_UPDATES.filter((u) => u.category === updateTab).map((item) => (
                <div
                  key={item.title}
                  className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${cardSurface}`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <span className={`text-[11px] font-mono font-semibold ${accentTeal}`}>
                        {item.source}
                      </span>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded ${
                          item.isLiveConnected
                            ? 'bg-[#26C6A6]/15 text-[#26C6A6]'
                            : isDark
                              ? 'bg-slate-800 text-slate-300'
                              : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {item.dateLabel}
                      </span>
                    </div>
                    <h4 className={`font-display text-sm font-bold ${headingText}`}>{item.title}</h4>
                    <p className={`text-xs leading-relaxed mt-1.5 ${mutedText}`}>{item.summary}</p>
                  </div>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold hover:underline self-start ${accentCyan}`}
                  >
                    <span>Visit Official Source</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className={`scroll-mt-16 py-16 lg:py-20 border-b ${sectionPrimary}`}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center mb-10">
            <p className={`text-xs font-semibold uppercase tracking-wider mb-2 ${onOceanEyebrow}`}>
              Research Collaboration
            </p>
            <h2 className={`font-display text-3xl font-bold tracking-tight mb-3 ${onOceanHeading}`}>
              Contact the eDNA Explorer Team
            </h2>
            <p className={`text-sm sm:text-base ${onOceanMuted}`}>
              Questions about marker compatibility, institutional onboarding, or biodiversity
              reporting workflows? Send us a message below.
            </p>
          </Reveal>

          <form
            onSubmit={handleContactSubmit}
            className={`border rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs ${cardSurface}`}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contact-name" className={`block text-sm font-medium mb-1.5 ${headingText}`}>
                  Full Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Dr. Ananya Sharma"
                  className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#21D4FD]/25 ${inputSurface}`}
                />
              </div>
              <div>
                <label htmlFor="contact-email" className={`block text-sm font-medium mb-1.5 ${headingText}`}>
                  Email Address
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="researcher@university.edu"
                  className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#21D4FD]/25 ${inputSurface}`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="contact-inst" className={`block text-sm font-medium mb-1.5 ${headingText}`}>
                Institution or Organization (Optional)
              </label>
              <input
                id="contact-inst"
                type="text"
                value={contactInstitution}
                onChange={(e) => setContactInstitution(e.target.value)}
                placeholder="Marine Ecology Institute"
                className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#21D4FD]/25 ${inputSurface}`}
              />
            </div>

            <div>
              <label htmlFor="contact-msg" className={`block text-sm font-medium mb-1.5 ${headingText}`}>
                Message
              </label>
              <textarea
                id="contact-msg"
                rows={4}
                required
                value={contactMessage}
                onChange={(e) => setContactMessage(e.target.value)}
                placeholder="Tell us about your eDNA project, markers, or dataset questions..."
                className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#21D4FD]/25 ${inputSurface}`}
              />
            </div>

            {contactStatus === 'sent' && (
              <div className={`flex items-center gap-2 text-sm bg-[#26C6A6]/10 border border-[#26C6A6]/30 rounded-lg px-4 py-3 ${accentTeal}`}>
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{contactFeedback}</span>
              </div>
            )}

            {contactStatus === 'error' && (
              <div className="text-sm text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-4 py-3">
                {contactFeedback}
              </div>
            )}

            <button
              type="submit"
              disabled={contactStatus === 'submitting'}
              style={{ background: 'linear-gradient(135deg, #0877C9, #26C6A6)' }}
              className="w-full sm:w-auto px-6 py-2.5 text-sm font-semibold text-white rounded-lg hover:opacity-95 disabled:opacity-60 transition-opacity cursor-pointer"
            >
              {contactStatus === 'submitting' ? 'Sending...' : 'Send Inquiry'}
            </button>
          </form>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#061426] text-[#A9B7C9] border-t border-slate-800/80 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5">
            <div className="inline-flex items-center gap-2 font-display text-base font-bold text-[#F5F8FC]">
              <Dna className="w-4 h-4 text-[#21D4FD]" />
              <span>eDNA Explorer</span>
            </div>
            <p className="text-xs text-[#A9B7C9] mt-2 leading-relaxed max-w-sm">
              Identifying Taxonomy and Assessing Biodiversity from Environmental DNA Datasets ·
              Problem Statement 25042.
            </p>
          </div>
          <div className="md:col-span-7 flex flex-wrap items-center md:justify-end gap-5 text-xs">
            <a href="#about" className="hover:text-[#F5F8FC] transition-colors">
              About
            </a>
            <a href="#biodiversity-db" className="hover:text-[#F5F8FC] transition-colors">
              Biodiversity Database
            </a>
            <a href="#research" className="hover:text-[#F5F8FC] transition-colors">
              Research
            </a>
            <a href="#resources" className="hover:text-[#F5F8FC] transition-colors">
              Resources
            </a>
            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className="inline-flex items-center gap-1 hover:text-[#F5F8FC] transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#26C6A6]" />
              <span>Researcher Sign In</span>
            </button>
            <span className="text-slate-500">© {new Date().getFullYear()} eDNA Explorer</span>
          </div>
        </div>
      </footer>
      </div>
    </div>
  );
}
