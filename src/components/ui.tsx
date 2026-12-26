import Link from 'next/link';

export function initials(name: string): string {
  const clean = name.replace(/^((Prof\.|Dr\.|Ir\.|H\.|Hj\.)\s*)+/gi, '').split(",")[0].trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

const MONOGRAM_TONES = [
  'bg-[#EAF2EC] text-[#17473A]',
  'bg-[#E9F6F0] text-[#177A4C]',
  'bg-[#FFF4DE] text-[#9A6A00]',
  'bg-[#F1F1EF] text-[#44464F]',
  'bg-[#FDECEC] text-[#B42323]',
  'bg-[#EAF2EC] text-[#17473A]',
];

export function Monogram({
  name,
  size = 'md',
  tone = 0,
}: {
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  tone?: number;
}) {
  const sizes = {
    sm: 'h-9 w-9 text-xs',
    md: 'h-11 w-11 text-sm',
    lg: 'h-14 w-14 text-base',
    xl: 'h-24 w-24 text-2xl',
  };
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${sizes[size]} ${MONOGRAM_TONES[tone % MONOGRAM_TONES.length]}`}
    >
      {initials(name)}
    </span>
  );
}

// Gambar profil voxel untuk enam persona bawaan, selaras adegan voxel
// di landing. Persona custom tetap monogram inisial.
const PERSONA_PROFILE_IDS = new Set([
  'prof-hardono',
  'bu-sari',
  'pak-wijaya',
  'bu-ratna',
  'pak-ahmad',
  'bu-maya',
]);

export function PersonaAvatar({
  personaId,
  name,
  size = 'md',
  tone = 0,
}: {
  personaId?: string | null;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  tone?: number;
}) {
  if (!personaId || !PERSONA_PROFILE_IDS.has(personaId)) {
    return <Monogram name={name} size={size} tone={tone} />;
  }
  const sizes = {
    sm: 'h-9 w-9',
    md: 'h-11 w-11',
    lg: 'h-14 w-14',
    xl: 'h-24 w-24',
  };
  return (
    // eslint-disable-next-line @next/next/no-img-element -- SVG statis lokal, tanpa optimasi next/image untuk static export
    <img
      src={`/personas/${personaId}.svg`}
      alt={`Gambar profil ${name}`}
      width={240}
      height={240}
      className={`inline-block shrink-0 rounded-full object-cover ring-1 ring-black/10 ${sizes[size]}`}
    />
  );
}

type IconName =
  | 'arrow-right'
  | 'arrow-left'
  | 'mic'
  | 'mic-off'
  | 'pause'
  | 'play'
  | 'refresh'
  | 'message'
  | 'check'
  | 'clock'
  | 'file'
  | 'book'
  | 'users'
  | 'chart'
  | 'history'
  | 'video'
  | 'search'
  | 'key'
  | 'stop'
  | 'send'
  | 'upload'
  | 'x';

const ICON_PATHS: Record<IconName, React.ReactNode> = {
  'arrow-right': <path d="M4 12h16m-6-6 6 6-6 6" />,
  'arrow-left': <path d="M20 12H4m6 6-6-6 6-6" />,
  mic: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </>
  ),
  'mic-off': (
    <>
      <path d="m4 4 16 16" />
      <path d="M9 9v2a3 3 0 0 0 5.1 2.1M15 10V6a3 3 0 0 0-5.9-.7M5 11a7 7 0 0 0 11.5 5.4M12 18v3" />
    </>
  ),
  pause: <path d="M9 5v14M15 5v14" />,
  play: <path d="m7 4 13 8-13 8z" />,
  refresh: <path d="M20 12a8 8 0 1 1-2.3-5.6M20 3v5h-5" />,
  message: <path d="M21 12a8 8 0 0 1-8 8H4l2.3-2.9A8 8 0 1 1 21 12Z" />,
  check: <path d="m4 12.5 5 5L20 6.5" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  file: (
    <>
      <path d="M6 2h8l4 4v16H6z" />
      <path d="M14 2v4h4M9 13h6M9 17h6" />
    </>
  ),
  book: (
    <>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5z" />
      <path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5M16 5.2a3.5 3.5 0 0 1 0 6.1M18.6 15.4c1.6.8 2.6 2.3 3 4.6" />
    </>
  ),
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  history: (
    <>
      <path d="M3 12a9 9 0 1 0 2.6-6.4L3 8" />
      <path d="M3 3v5h5M12 7v5l3 2" />
    </>
  ),
  video: (
    <>
      <rect x="2" y="6" width="13" height="12" rx="2" />
      <path d="m15 10 7-3v10l-7-3" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="15" r="4.5" />
      <path d="m11.2 11.8 9.3-9.3M17 6l3 3M14 9l2.5 2.5" />
    </>
  ),
  stop: <rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor" stroke="none" />,
  send: <path d="m21 3-9.5 9.5M21 3l-6.8 18-2.7-8.5L3 9.8z" />,
  upload: <path d="M12 16V4m0 0 4 4m-4-4L8 8M4 20h16" />,
  x: <path d="m6 6 12 12M18 6 6 18" />,
};

export function Icon({ name, className = 'h-5 w-5' }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {ICON_PATHS[name]}
    </svg>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element -- SVG statis lokal */}
      <img src="/logo/gladi-a-lockup.svg" alt="Gladi" width={117} height={40} className="h-8 w-auto sm:h-10" />
      {!compact && (
        <span className="hidden border-l border-line pl-3 text-[11px] leading-tight text-secondary sm:block">
          Latihan hari ini,
          <br />
          lebih percaya diri besok.
        </span>
      )}
    </span>
  );
}

const NAV = [
  { href: '/', label: 'Beranda' },
  { href: '/simulation', label: 'Simulasi' },
  { href: '/bank-soal', label: 'Bank Soal' },
  { href: '/review', label: 'Review' },
  { href: '/history', label: 'Riwayat' },
  { href: '/#faq', label: 'FAQ' },
];

export function SiteHeader({ active }: { active?: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        <Link href="/" aria-label="Gladi beranda" className="inline-flex min-h-[44px] items-center">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-7 text-sm text-secondary lg:flex" aria-label="Utama">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={
                active === item.label
                  ? 'border-b-2 border-primary pb-1 font-medium text-ink'
                  : 'transition-colors hover:text-ink'
              }
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <Link
          href="/simulation"
          className="inline-flex min-h-[44px] items-center bg-ink px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-black"
        >
          Mulai Sekarang
        </Link>
      </div>
      <nav
        className="flex gap-1 overflow-x-auto border-t border-line px-2 text-sm text-secondary lg:hidden"
        aria-label="Utama seluler"
      >
        {NAV.slice(1).map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`inline-flex min-h-[44px] items-center whitespace-nowrap px-2 ${active === item.label ? 'font-semibold text-primary' : ''}`}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-paper">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 py-10 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-10">
        <div>
          <Logo />
          <p className="mt-3 max-w-sm text-sm text-secondary">
            Latihan sidang skripsi dengan AI penguji. Gratis tanpa API key, atau pakai API key OpenRouter kamu
            sendiri. Tanpa akun. Data tersimpan lokal di browser.
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-2 text-sm text-secondary" aria-label="Footer">
          <Link href="/" className="inline-flex min-h-[44px] items-center px-2 hover:text-ink">Beranda</Link>
          <Link href="/simulation" className="inline-flex min-h-[44px] items-center px-2 hover:text-ink">Simulasi</Link>
          <Link href="/bank-soal" className="inline-flex min-h-[44px] items-center px-2 hover:text-ink">Bank Soal</Link>
          <Link href="/#faq" className="inline-flex min-h-[44px] items-center px-2 hover:text-ink">FAQ</Link>
          <Link href="/privacy" className="inline-flex min-h-[44px] items-center px-2 hover:text-ink">Privasi</Link>
          <Link href="/terms" className="inline-flex min-h-[44px] items-center px-2 hover:text-ink">Syarat</Link>
        </nav>
        <p className="text-sm text-muted">
          © {new Date().getFullYear()} Gladi. Dibuat oleh{' '}
          <a href="https://meowlabs.id" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center text-secondary underline-offset-4 hover:underline">
            Meow Labs
          </a>
          .
        </p>
      </div>
    </footer>
  );
}

export function PageShell({
  active,
  title,
  intro,
  children,
}: {
  active?: string;
  title: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader active={active} />
      <main className="mx-auto max-w-[1100px] px-4 py-10 sm:px-6 lg:px-10">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        {intro && <p className="mt-3 max-w-2xl text-secondary">{intro}</p>}
        <div className="mt-8">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}

export function ModeSelect({
  mode,
  onChange,
}: {
  mode: 'meowlabs' | 'byok';
  onChange: (mode: 'meowlabs' | 'byok') => void;
}) {
  const options = [
    {
      value: 'meowlabs' as const,
      title: 'Gratis tanpa API key (mesin Meow Labs)',
      desc: 'Langsung pakai. Model dipilih server dan ada batas pemakaian per jam.',
    },
    {
      value: 'byok' as const,
      title: 'API key OpenRouter sendiri',
      desc: 'Kamu memilih model sendiri. Key hanya tersimpan di browser ini.',
    },
  ];
  return (
    <div className="rounded-[10px] border border-line bg-surface p-5">
      <p className="text-sm font-medium text-ink">Mesin AI</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Mesin AI">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={mode === option.value}
            onClick={() => onChange(option.value)}
            className={`min-h-[44px] rounded-[10px] border p-4 text-left transition-colors ${
              mode === option.value
                ? 'border-primary bg-[#EAF2EC]'
                : 'border-line hover:border-primary'
            }`}
          >
            <span className="block text-sm font-semibold text-ink">{option.title}</span>
            <span className="mt-1 block text-xs text-secondary">{option.desc}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Catatan risiko mode API key sendiri, dipakai di modal Simulasi
 * dan Review supaya bunyinya tidak beda antar halaman. Key
 * tersimpan plaintext di localStorage, pola umum BYOK, risiko
 * nyata bila ada XSS atau ekstensi browser jahat.
 */
export function ApiKeyRiskNote() {
  return (
    <p className="mt-3 rounded-[10px] border border-line bg-paper px-3 py-2 text-xs leading-relaxed text-secondary">
      Key tersimpan apa adanya (plaintext) di browser ini (localStorage), tidak
      dikirim ke server Gladi. Script jahat di halaman ini (XSS) atau ekstensi
      browser yang nakal bisa membacanya. Pakai key khusus Gladi dengan batas
      saldo kecil, jangan key utama.
    </p>
  );
}
