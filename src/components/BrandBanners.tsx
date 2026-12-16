import { useState, useEffect } from 'react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabase';
import { motion } from 'motion/react';
import { useSettings } from '../context/SettingsContext';

type Theme = 'dark' | 'light' | 'red';

interface Brand {
  name: string;
  label: string;    // used only by the fallback photo tile
  image: string;    // fallback photo tile background
  logo?: string;    // file in /public/brands — when present, renders the logo card
  logoClass: string; // per-brand size (object-contain max-w/max-h), tuned so all 5 carry equal visual weight
  theme: Theme;
  featured: boolean;
}

// The 5 brand logo cards delivered by the designer, adapted from their Next.js
// "Shop by brand" package into our React/Tailwind component. Product counts and
// category chips come live from the DB; `image`/`label` are kept as the fallback
// photo tile for any brand that has no logo card.
// logoClass max-w/max-h follow the designer's per-brand proportions (shop/config.ts
// logoWidth/logoHeight) so logos balance optically despite different aspect ratios.
const BRANDS: Brand[] = [
  { name: 'Nike', label: 'NIKE FUTBOL', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80&w=800', logo: '/brands/nike.svg', logoClass: 'max-w-[200px] max-h-[72px]', theme: 'dark', featured: true },
  { name: 'Adidas', label: 'ADIDAS FUTBOL', image: 'https://images.unsplash.com/photo-1587563871167-1ee9c731aefb?auto=format&fit=crop&q=80&w=800', logo: '/brands/adidas.svg', logoClass: 'max-w-[150px] max-h-[100px]', theme: 'light', featured: true },
  { name: 'Puma', label: 'PUMA FUTBOL', image: 'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&q=80&w=800', logo: '/brands/puma.svg', logoClass: 'max-w-[138px] max-h-[70px]', theme: 'red', featured: false },
  { name: 'Joma', label: 'JOMA', image: 'https://images.unsplash.com/photo-1511886929837-354d827aae26?auto=format&fit=crop&q=80&w=800', logo: '/brands/joma.png', logoClass: 'max-w-[150px] max-h-[64px]', theme: 'light', featured: false },
  { name: 'New Balance', label: 'NEW BALANCE', image: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&q=80&w=800', logo: '/brands/newbalance.webp', logoClass: 'max-w-[135px] max-h-[74px]', theme: 'dark', featured: false },
];

// Inter, scoped to the numbers / "PRODUCTS" label / chips / CTA on these cards only
// (loaded in index.html at weights 600 + 800). Never applied globally.
const INTER: CSSProperties = { fontFamily: "'Inter', system-ui, sans-serif" };

const MAX_CHIPS = 4;

interface Chip {
  label: string;    // display, title-cased
  category: string; // exact DB category string (for the ?category= param)
}

// "NATIONAL TEAMS" -> "National Teams"
function titleCase(s: string): string {
  return s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
}

export function BrandBanners() {
  const { brandImages } = useSettings();
  const [brandCounts, setBrandCounts] = useState<Record<string, number>>({});
  const [brandChips, setBrandChips] = useState<Record<string, Chip[]>>({});

  useEffect(() => {
    const fetchBrandData = async () => {
      // One read-only query: brand x category for all online products.
      const { data } = await supabase
        .from('products')
        .select('brand,category')
        .eq('is_online', true)
        .not('brand', 'is', null);
      if (!data) return;

      const counts: Record<string, number> = {};
      // brand -> (exact category string -> count)
      const catCounts: Record<string, Record<string, number>> = {};
      for (const p of data as { brand: string | null; category: string | null }[]) {
        if (!p.brand) continue;
        counts[p.brand] = (counts[p.brand] || 0) + 1;
        if (p.category) {
          (catCounts[p.brand] ??= {})[p.category] = (catCounts[p.brand]?.[p.category] || 0) + 1;
        }
      }

      const chips: Record<string, Chip[]> = {};
      for (const [brand, cats] of Object.entries(catCounts)) {
        chips[brand] = Object.entries(cats)
          .sort((a, b) => b[1] - a[1]) // most products first
          .slice(0, MAX_CHIPS)
          .map(([category]) => ({ label: titleCase(category), category }));
      }

      setBrandCounts(counts);
      setBrandChips(chips);
    };
    fetchBrandData();
  }, []);

  const featured = BRANDS.filter(b => b.featured);
  const rest = BRANDS.filter(b => !b.featured);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex items-end justify-between mb-8">
        <div>
          <h2 className="text-4xl font-black font-headline uppercase italic tracking-tighter">SHOP BY BRAND</h2>
          <p className="text-zinc-500 font-bold uppercase tracking-widest text-[10px] mt-2">Top football brands — all in one place</p>
        </div>
        <Link
          to="/brands"
          className="text-zinc-900 font-bold uppercase tracking-widest text-[10px] hover:text-[var(--primary-color)] transition-colors border-b-2 border-zinc-900 hover:border-[var(--primary-color)] pb-1"
        >
          View All Brands
        </Link>
      </div>

      {/* Row 1: Nike + Adidas — featured (larger cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        {featured.map((brand, idx) => (
          <BrandCard
            key={brand.name}
            brand={brand}
            count={brandCounts[brand.name] ?? 0}
            chips={brandChips[brand.name] ?? []}
            overrideImage={brandImages[brand.name]?.image}
            overrideTitle={brandImages[brand.name]?.title}
            idx={idx}
          />
        ))}
      </div>

      {/* Row 2: Puma + Joma + New Balance */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {rest.map((brand, idx) => (
          <BrandCard
            key={brand.name}
            brand={brand}
            count={brandCounts[brand.name] ?? 0}
            chips={brandChips[brand.name] ?? []}
            overrideImage={brandImages[brand.name]?.image}
            overrideTitle={brandImages[brand.name]?.title}
            idx={idx + 2}
          />
        ))}
      </div>
    </section>
  );
}

interface BrandCardProps {
  brand: Brand;
  count: number;
  chips: Chip[];
  overrideImage?: string;
  overrideTitle?: string;
  idx: number;
}

// Per-theme card styling, adapted from the designer's shop.module.css.
// Red uses the site's --primary-color rather than a hardcoded hex.
const THEME: Record<Theme, { card: string; style?: CSSProperties; muted: string; line: string; chip: string; logoWhite: boolean }> = {
  dark: { card: 'bg-zinc-900 text-white', muted: 'text-zinc-400', line: 'border-white/30', chip: 'bg-white/10 hover:bg-white/25', logoWhite: true },
  red: { card: 'text-white', style: { backgroundColor: 'var(--primary-color)' }, muted: 'text-white/80', line: 'border-white/30', chip: 'bg-white/15 hover:bg-white/30', logoWhite: true },
  light: { card: 'bg-[#ededea] text-zinc-900', muted: 'text-zinc-600', line: 'border-black/15', chip: 'bg-black/[0.06] hover:bg-black/10', logoWhite: false },
};

function BrandCard({ brand, count, chips, overrideImage, overrideTitle, idx }: BrandCardProps) {
  const [logoFailed, setLogoFailed] = useState(false);
  const logoSrc = overrideImage || brand.logo;

  // Rule 5: a brand with no logo card keeps the current (photo-banner) tile.
  if (!logoSrc) {
    return (
      <FallbackTile
        name={brand.name}
        label={overrideTitle || brand.label}
        image={overrideImage || brand.image}
        featured={brand.featured}
        count={count}
        idx={idx}
      />
    );
  }

  const t = THEME[brand.theme];
  // Don't whiten an admin-provided override image (it may be full-colour).
  const whiten = t.logoWhite && !overrideImage;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ delay: idx * 0.07 }}
      viewport={{ once: true }}
      className={`relative overflow-hidden rounded-xl group flex flex-col justify-between gap-5 ${t.card} ${brand.featured ? 'min-h-[300px] p-8' : 'min-h-[270px] p-6'}`}
      style={t.style}
    >
      {/* Top: logo (left) + live product count (right) */}
      <div className="flex items-start justify-between gap-4">
        {logoFailed ? (
          <span className="font-headline font-black uppercase tracking-tight text-2xl">{brand.name}</span>
        ) : (
          <img
            src={logoSrc}
            alt={brand.name}
            className={`block h-auto w-auto object-contain ${brand.logoClass} ${whiten ? 'brightness-0 invert' : ''}`}
            loading={idx === 0 ? 'eager' : 'lazy'}
            fetchPriority={idx === 0 ? 'high' : 'auto'}
            decoding="async"
            onError={() => setLogoFailed(true)}
          />
        )}
        <div className="flex flex-col items-end leading-none shrink-0">
          <span style={INTER} className={`font-extrabold ${brand.featured ? 'text-4xl' : 'text-3xl'}`}>{count}</span>
          <span style={INTER} className={`text-[10px] font-semibold uppercase tracking-widest mt-1 ${t.muted}`}>products</span>
        </div>
      </div>

      {/* Category chips — only categories where this brand has online products */}
      {chips.length > 0 && (
        <div className="relative z-10 flex flex-wrap gap-2">
          {chips.map(chip => (
            <Link
              key={chip.category}
              style={INTER}
              to={`/brand/${encodeURIComponent(brand.name)}?category=${encodeURIComponent(chip.category)}`}
              className={`${t.chip} rounded-full px-3.5 py-2 text-[13px] font-semibold leading-none transition-colors`}
            >
              {chip.label}
            </Link>
          ))}
        </div>
      )}

      {/* Foot: "Shop all {Brand}" CTA — its ::after overlay makes the whole card clickable */}
      <div className={`flex justify-end border-t ${t.line} pt-4`}>
        <Link
          style={INTER}
          to={`/brand/${encodeURIComponent(brand.name)}`}
          className="text-sm font-semibold whitespace-nowrap group-hover:underline after:content-[''] after:absolute after:inset-0"
        >
          Shop all {brand.name} &rarr;
        </Link>
      </div>
    </motion.div>
  );
}

// The previous photographic banner tile, kept as the fallback for a brand with no logo card.
function FallbackTile({ name, label, image, featured, count, idx }: { name: string; label: string; image: string; featured: boolean; count: number; idx: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ delay: idx * 0.07 }}
      viewport={{ once: true }}
      className="relative overflow-hidden rounded-xl bg-zinc-900 group cursor-pointer"
      style={{ aspectRatio: '16/9' }}
    >
      <Link to={`/brand/${encodeURIComponent(name)}`} className="block w-full h-full">
        <img
          src={image}
          alt={name}
          className="absolute inset-0 w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
          style={{ backgroundColor: '#050505' }}
          loading={idx === 0 ? 'eager' : 'lazy'}
          fetchPriority={idx === 0 ? 'high' : 'auto'}
          decoding="async"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-black/80 via-black/30 to-transparent" />
        <div className={featured ? 'absolute top-0 left-0 p-6 sm:p-8' : 'absolute top-0 left-0 p-3'}>
          <p className={featured
            ? 'text-zinc-300 text-[11px] font-bold uppercase tracking-widest mb-1 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]'
            : 'text-zinc-400 text-[9px] font-medium uppercase tracking-widest mb-1 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]'}>
            {count > 0 ? `${count} Products` : 'Browse Collection'}
          </p>
          <h3 className={featured
            ? 'text-white font-black font-headline uppercase not-italic tracking-widest text-xl sm:text-2xl leading-tight mb-3 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]'
            : 'text-white font-black font-headline uppercase not-italic tracking-widest text-base leading-tight mb-2 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]'}>
            {label}
          </h3>
          <span className={featured
            ? 'inline-flex items-center gap-2 bg-[var(--primary-color)] hover:bg-red-700 text-white text-[11px] font-black uppercase tracking-widest px-4 py-2 rounded transition-all duration-200 hover:shadow-[0_0_12px_rgba(185,0,20,0.6)]'
            : 'inline-flex items-center gap-2 bg-[var(--primary-color)] hover:bg-red-700 text-white text-[9px] font-bold uppercase tracking-widest px-3 py-1 rounded transition-all duration-200 hover:shadow-[0_0_12px_rgba(185,0,20,0.6)]'}>
            Shop {name} &rarr;
          </span>
        </div>
      </Link>
    </motion.div>
  );
}
