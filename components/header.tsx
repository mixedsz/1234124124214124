'use client';

import Link from 'next/link';
import { useState, useRef, useEffect } from 'react';
import { Menu, X, ShoppingCart, BookOpen, ChevronDown, LogOut, User, Loader2, Package, LayoutDashboard } from 'lucide-react';
import { HolidayLights, HolidayLogoHat } from '@/components/holiday-layer';
import { Flag } from '@/components/flag';
import { useBasket } from '@/contexts/basket-context';
import { useCurrency } from '@/contexts/currency-context';
import { useSite } from '@/contexts/site-context';
import { createBasket, getAuthUrl } from '@/lib/tebex';

const BASKET_KEY = 'tebex_basket_ident';
const DISCORD_SERVER_ID = '1056710846938361976'; // flakedev Discord server ID

declare global {
  interface Window {
    Tebex?: {
      checkout: { init: (c: { ident: string }) => void; launch: () => void; on: (e: string, cb: (d?: unknown) => void) => void; close: () => void; };
      portal?: { init: (c: { token: string; theme?: string; colors?: { name: string; color: string }[] }) => void; launch: () => void; };
    };
  }
}

const DiscordIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z" />
  </svg>
);

const CoinIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 512 512" fill="currentColor" aria-hidden="true">
    <path d="M0 405.3V448c0 35.3 86 64 192 64s192-28.7 192-64v-42.7C342.7 434.4 267.2 448 192 448S41.3 434.4 0 405.3zM384 85.3V128c0 35.3-86 64-192 64S0 163.3 0 128V85.3C0 50 86 21.3 192 21.3s192 28.7 192 64zM0 298.7V341.3c0 35.3 86 64 192 64s192-28.7 192-64v-42.7c-41.3 29.1-116.8 42.7-192 42.7S41.3 327.8 0 298.7zM0 192v42.7c0 35.3 86 64 192 64s192-28.7 192-64V192c-41.3 29.1-116.8 42.7-192 42.7S41.3 221.1 0 192zM512 362.7c0 23.3-38.3 43.6-96 55.4V375c39.6-9.1 64-24.8 64-44.4v-31.8c-26.6 15.6-67.2 26-114.7 29.5-6.5 .5-13 1.1-19.7 1.4v40.9c0 5 1.5 9.7 4.1 14.1-16 4.7-33.8 8.4-53.1 11v43.2c65.5-8.2 121.1-27 155.4-52.6v31.7c0 23.3-38.3 43.6-96 55.4V506c74.8-13.4 128-39.6 128-68v-75.3zM416 266.7c0 35.3-86 64-192 64-16.7 0-32.9-1.3-48.6-3.8V369c15.2 2.5 31.4 4.3 48.6 4.3 106 0 192-28.7 192-64v-42.7zM416 160c0 35.3-86 64-192 64-16.7 0-32.9-1.3-48.6-3.8V262.3c15.2 2.5 31.4 4.3 48.6 4.3 106 0 192-28.7 192-64V160z" />
  </svg>
);

const CURRENCIES = [
  { code: 'USD', flag: 'us', label: 'US Dollar' },
  { code: 'EUR', flag: 'eu', label: 'Euro' },
  { code: 'GBP', flag: 'gb', label: 'British Pound' },
  { code: 'CAD', flag: 'ca', label: 'Canadian Dollar' },
  { code: 'AUD', flag: 'au', label: 'Australian Dollar' },
  { code: 'NZD', flag: 'nz', label: 'NZ Dollar' },
  { code: 'CHF', flag: 'ch', label: 'Swiss Franc' },
  { code: 'SEK', flag: 'se', label: 'Swedish Krona' },
  { code: 'NOK', flag: 'no', label: 'Norwegian Krone' },
  { code: 'DKK', flag: 'dk', label: 'Danish Krone' },
  { code: 'PLN', flag: 'pl', label: 'Polish Złoty' },
  { code: 'BRL', flag: 'br', label: 'Brazilian Real' },
  { code: 'MXN', flag: 'mx', label: 'Mexican Peso' },
  { code: 'JPY', flag: 'jp', label: 'Japanese Yen' },
];

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [discordHover, setDiscordHover] = useState(false);
  const [discordMembers, setDiscordMembers] = useState<number | null>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const currencyRef = useRef<HTMLDivElement>(null);

  const { itemCount, isAuthenticated, username, loading } = useBasket();
  const { currency, setCurrency } = useCurrency();
  const { hasMap } = useSite();

  const activeCurrency = CURRENCIES.find(c => c.code === currency) ?? CURRENCIES[0];

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  // Fetch Discord member count
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    fetch('/api/discord-members', { signal: controller.signal })
      .then(r => r.json())
      .then(data => { if (data?.members) setDiscordMembers(data.members); })
      .catch(() => {})
      .finally(() => clearTimeout(timeout));
    return () => { controller.abort(); clearTimeout(timeout); };
  }, []);

  // Avatar with localStorage caching — no flicker on navigation
  useEffect(() => {
    if (!username) { setAvatarUrl(null); return; }
    const cacheKey = `fivem_avatar_${username}`;
    const cached = localStorage.getItem(cacheKey);
    if (cached) { setAvatarUrl(cached); return; }
    fetch(`/api/fivem-avatar?username=${encodeURIComponent(username)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.url) { setAvatarUrl(d.url); localStorage.setItem(cacheKey, d.url); }
        else setAvatarUrl(null);
      })
      .catch(() => setAvatarUrl(null));
  }, [username]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
      if (currencyRef.current && !currencyRef.current.contains(event.target as Node)) {
        setCurrencyOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleFiveMLogin = async () => {
    setLoginLoading(true);
    try {
      let ident = localStorage.getItem(BASKET_KEY);
      if (!ident) {
        const origin = window.location.origin;
        const b = await createBasket(`${origin}/cart`, `${origin}/checkout-complete`);
        if (!b) throw new Error('Could not create session');
        ident = b.ident;
        localStorage.setItem(BASKET_KEY, ident);
      }
      // Use /scripts without query params - Tebex will add its own success indicator
      const returnUrl = `${window.location.origin}/scripts`;
      const authUrl = await getAuthUrl(ident, returnUrl);
      if (!authUrl) throw new Error('Could not get auth URL');
      window.location.replace(authUrl);
    } catch {
      setLoginLoading(false);
    }
  };

  const handleOpenPortal = () => {
    setProfileOpen(false);
    if (window.Tebex?.portal) {
      window.Tebex.portal.init({
        token: process.env.NEXT_PUBLIC_TEBEX_PUBLIC_TOKEN || '',
        theme: 'dark',
        colors: [{ name: 'primary', color: '#3B82F6' }],
      });
      window.Tebex.portal.launch();
    } else {
      window.open('https://checkout.tebex.io/account', '_blank');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(BASKET_KEY);
    window.location.href = '/scripts';
  };

  const showProfile = !loading && isAuthenticated && username;

  // The server decides who sees the Admin Panel button. Everyone else gets a "no" and no trace of it.
  const [showAdmin, setShowAdmin] = useState(false);
  const [adminLoading, setAdminLoading] = useState(false);
  useEffect(() => {
    setShowAdmin(false);
    if (!showProfile) return;
    const basketIdent = localStorage.getItem(BASKET_KEY);
    const key = `menu_${basketIdent}_${username}`;
    try { const saved = sessionStorage.getItem(key); if (saved) { setShowAdmin(saved === '1'); return; } } catch { /* storage blocked */ }
    let current = true;
    fetch('/api/admin/auth/visible', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ basketIdent }) })
      .then(res => res.json())
      .then(d => {
        if (!current) return;
        setShowAdmin(d.show === true);
        try { sessionStorage.setItem(key, d.show === true ? '1' : '0'); } catch { /* storage blocked */ }
      })
      .catch(() => {});
    return () => { current = false; };
  }, [showProfile, username]);

  const openAdmin = async () => {
    setAdminLoading(true);
    try {
      const res = await fetch('/api/admin/auth/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ basketIdent: localStorage.getItem(BASKET_KEY) }) });
      const d = await res.json();
      if (d.url) { window.location.assign(d.url); return; }
      window.alert(d.error ?? 'Could not open the admin panel. Try again.');
    } catch { window.alert('Could not open the admin panel. Try again.'); }
    setAdminLoading(false);
  };

  return (
    <header style={{ fontFamily: 'FlakeText, var(--font-sans), sans-serif' }} className="sticky top-0 z-50 bg-neutral-900 border-b border-white/10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-[72px] items-center justify-between">
          {/* Logo */}
          <Link href="/" className="relative flex items-center gap-2 flex-shrink-0">
            <img src="/flake-f.png" alt="Flake Development" width={49} height={36} className="h-9 w-auto" /><HolidayLogoHat />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-8">
            <Link href="/subscription" className="relative text-[15px] font-semibold text-neutral-200 hover:text-white transition"><span className="absolute left-0 bottom-full -mb-[3px] whitespace-nowrap text-[11px] leading-none text-[#7fa6ff]">All scripts</span>Subscription</Link>
            <Link href="/scripts" className="text-[15px] font-semibold text-neutral-200 hover:text-white transition">Scripts</Link>
            {hasMap && <Link href="/map" className="text-[15px] font-semibold text-neutral-200 hover:text-white transition">MLO Map</Link>}
            {process.env.NEXT_PUBLIC_VENYM_URL && <Link href="/venym" className="text-[15px] font-semibold text-neutral-200 hover:text-white transition">Discord Bot</Link>}
            <Link href="/support" className="text-[15px] font-semibold text-neutral-200 hover:text-white transition">Support</Link>
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-2">

            {/* Currency selector */}
            <div className="relative hidden sm:block" ref={currencyRef} translate="no">
              <button
                onClick={() => setCurrencyOpen(o => !o)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-neutral-300 hover:text-white hover:bg-neutral-800 transition text-sm"
                title="Select currency"
              >
                <CoinIcon className="w-4 h-4" />
                <span className="font-medium text-xs">{activeCurrency.code}</span>
                <ChevronDown className={`w-3 h-3 transition-transform ${currencyOpen ? 'rotate-180' : ''}`} />
              </button>
              {currencyOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-neutral-800 border border-neutral-700 rounded-xl shadow-xl py-1 z-50 max-h-72 overflow-y-auto scrollbar-hide">
                  {CURRENCIES.map(c => (
                    <button
                      key={c.code}
                      onClick={() => { setCurrency(c.code); setCurrencyOpen(false); }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-neutral-700 transition text-left ${currency === c.code ? 'text-blue-400' : 'text-neutral-300'}`}
                    >
                      <Flag code={c.flag} />
                      <span className="font-semibold">{c.code}</span>
                      <span className="text-neutral-500 text-xs ml-auto">{c.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Documentation */}
            <Link href="/docs" aria-label="Documentation" title="Documentation" className="cut-br inline-flex h-9 w-9 items-center justify-center bg-white/[0.06] text-neutral-400 transition-colors hover:bg-white/[0.12] hover:text-white"><BookOpen className="h-[17px] w-[17px]" /></Link>

            {/* Discord */}
            <div className="relative">
              <a
                aria-label="Discord"
                href="/discord"
                target="_blank"
                rel="noopener noreferrer"
                className="cut-br inline-flex h-9 w-9 items-center justify-center bg-white/[0.06] text-neutral-400 transition-colors hover:bg-white/[0.12] hover:text-white"
                onMouseEnter={() => setDiscordHover(true)}
                onMouseLeave={() => setDiscordHover(false)}
              >
                <DiscordIcon className="w-5 h-5" />
              </a>
              {discordHover && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 px-3 py-2 bg-[#5865F2] rounded-lg shadow-xl whitespace-nowrap z-50 animate-fade-in">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                    <span className="text-white text-xs font-medium">
                      {discordMembers ? `${discordMembers.toLocaleString()} members` : 'Join Discord'}
                    </span>
                  </div>
                  <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-[#5865F2] rotate-45" />
                </div>
              )}
            </div>

            {/* Cart */}
            <Link href="/cart" aria-label="Cart" className="relative">
              <span className="cut-br inline-flex h-9 w-9 items-center justify-center bg-white/[0.06] text-neutral-400 transition-colors hover:bg-white/[0.12] hover:text-white"><ShoppingCart className="h-[17px] w-[17px]" /></span>
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center text-xs font-bold bg-blue-600 text-white rounded-full">
                  {itemCount}
                </span>
              )}
            </Link>

            {/* Profile or Login Button */}
            {loading ? (
              <div className="hidden lg:block w-32 h-9 bg-neutral-800 rounded-lg animate-pulse" />
            ) : showProfile ? (
              <div className="relative hidden lg:block" ref={profileRef}>
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white text-sm font-medium transition"
                >
                  <div className="w-7 h-7 rounded-full bg-neutral-600 flex items-center justify-center overflow-hidden flex-shrink-0">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt={username ?? ''} className="w-full h-full object-cover" onError={() => setAvatarUrl(null)} />
                    ) : (
                      <User className="w-4 h-4" />
                    )}
                  </div>
                  <span>{username}</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${profileOpen ? 'rotate-180' : ''}`} />
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-64 rounded-xl bg-neutral-800 border border-neutral-700 shadow-xl overflow-hidden">
                    <div className="py-2">
                      {showAdmin && (
                        <button
                          onClick={openAdmin}
                          disabled={adminLoading}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-blue-400 hover:bg-neutral-700 hover:text-blue-300 transition w-full text-left disabled:opacity-60"
                          >
                            {adminLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LayoutDashboard className="w-4 h-4" />}
                            Admin Panel
                          </button>
                      )}
                      <button
                        onClick={handleOpenPortal}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-neutral-300 hover:bg-neutral-700 hover:text-white transition w-full text-left"
                      >
                        <Package className="w-4 h-4" />
                        Manage Orders &amp; Subscriptions
                      </button>
                      <a
                        href="/discord"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-neutral-300 hover:bg-neutral-700 hover:text-white transition"
                      >
                        <DiscordIcon className="w-4 h-4" />
                        Connect with Discord
                      </a>
                      <div className="my-2 border-t border-neutral-700" />
                      <button
                        onClick={handleLogout}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-red-400 hover:bg-neutral-700 hover:text-red-300 transition w-full text-left"
                      >
                        <LogOut className="w-4 h-4" />
                        Logout
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={handleFiveMLogin}
                disabled={loginLoading}
                className="hidden lg:flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-70 disabled:cursor-not-allowed text-white text-sm font-medium transition"
              >
                {loginLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z" />
                  </svg>
                )}
                {loginLoading ? 'Connecting...' : 'Login with FiveM'}
              </button>
            )}

            {/* Mobile menu button */}
            <button
              type="button"
              className="lg:hidden p-2 text-neutral-300 hover:text-white"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="lg:hidden py-4 border-t border-neutral-800">
            <nav className="flex flex-col gap-4">
              <Link href="/subscription" className="text-sm font-medium text-neutral-300 hover:text-white transition" onClick={() => setMobileMenuOpen(false)}>Subscription</Link>
              <Link href="/scripts" className="text-sm font-medium text-neutral-300 hover:text-white transition" onClick={() => setMobileMenuOpen(false)}>Scripts</Link>
              {hasMap && <Link href="/map" className="text-sm font-medium text-neutral-300 hover:text-white transition" onClick={() => setMobileMenuOpen(false)}>MLO Map</Link>}
              {process.env.NEXT_PUBLIC_VENYM_URL && <Link href="/venym" className="text-sm font-medium text-neutral-300 hover:text-white transition" onClick={() => setMobileMenuOpen(false)}>Discord Bot</Link>}
              <Link href="/support" className="text-sm font-medium text-neutral-300 hover:text-white transition" onClick={() => setMobileMenuOpen(false)}>Support</Link>

              {/* Mobile currency */}
              <div className="pt-2 border-t border-neutral-800" translate="no">
                <p className="text-xs text-neutral-500 mb-2">Currency</p>
                <div className="flex flex-wrap gap-2">
                  {CURRENCIES.map(c => (
                    <button
                      key={c.code}
                      onClick={() => { setCurrency(c.code); setMobileMenuOpen(false); }}
                      className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${currency === c.code ? 'bg-blue-600 text-white' : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'}`}
                    >
                      <Flag code={c.flag} className="w-[18px]" />
                      <span>{c.code}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Mobile Profile/Login */}
              {showProfile ? (
                <>
                  <div className="pt-2 border-t border-neutral-800">
                    <div className="flex items-center gap-2 px-2 py-2 text-white">
                      <div className="w-8 h-8 rounded-full bg-neutral-700 flex items-center justify-center overflow-hidden flex-shrink-0">
                        {avatarUrl ? (
                          <img src={avatarUrl} alt={username ?? ''} className="w-full h-full object-cover" onError={() => setAvatarUrl(null)} />
                        ) : (
                          <User className="w-5 h-5" />
                        )}
                      </div>
                      <span className="font-medium">{username}</span>
                    </div>
                  </div>
                  {showAdmin && (
                    <button
                      onClick={openAdmin}
                      disabled={adminLoading}
                      className="flex items-center gap-2 text-sm font-medium text-blue-400 hover:text-blue-300 transition text-left disabled:opacity-60"
                      >
                        {adminLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LayoutDashboard className="w-4 h-4" />}
                        Admin Panel
                      </button>
                  )}
                  <button
                    onClick={() => { setMobileMenuOpen(false); handleOpenPortal(); }}
                    className="flex items-center gap-2 text-sm font-medium text-neutral-300 hover:text-white transition text-left"
                  >
                    <Package className="w-4 h-4" />
                    Manage Orders
                  </button>
                  <a
                    href="/discord"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 text-sm font-medium text-neutral-300 hover:text-white transition"
                  >
                    <DiscordIcon className="w-4 h-4" />
                    Connect with Discord
                  </a>
                  <button
                    onClick={() => { setMobileMenuOpen(false); handleLogout(); }}
                    className="flex items-center gap-2 text-sm font-medium text-red-400 hover:text-red-300 transition text-left"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </>
              ) : (
                <button
                  onClick={() => { setMobileMenuOpen(false); handleFiveMLogin(); }}
                  disabled={loginLoading}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-70 text-white text-sm font-medium transition w-fit"
                >
                  {loginLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z" />
                    </svg>
                  )}
                  Login with FiveM
                </button>
              )}
            </nav>
          </div>
        )}
      </div>
      <HolidayLights />
    </header>
  );
}
