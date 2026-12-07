import { Link, useLocation } from "wouter";
import { LayoutDashboard, Users, Box, ArrowRightLeft, Terminal, Cpu, PanelLeftClose, PanelLeftOpen, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CardPanel } from "@/components/card-panel";
import { useCard } from "@/hooks/use-card";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useHealthCheck } from "@workspace/api-client-react";
import lbtcIcon from '../img/lbtc.png';
import lbtcIcon2 from '../img/lbtc2.png';
import github from '../img/github.jpg';

type NavItem = {
  href: string;
  label: React.ReactNode;
  icon: React.ReactNode;
  external?: boolean;
  separator?: boolean;
};

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sidebar-collapsed') || 'false'); }
    catch { return false; }
  });
  const [isEmbedded] = useState(() =>
    typeof window !== 'undefined' && window.location.search.includes('embed=1')
  );
  const { data: health } = useHealthCheck();
  const { isOpen: isCardOpen, close: closeCard } = useCard();
  const navRef = useRef<HTMLDivElement>(null);
  const isAdmin = location === '/admin';

  const navItems = useMemo<NavItem[]>(() => [
    {
      href: "https://bitcointalk.org/index.php?topic=5583689.new#new",
      label: <span className="text-blue-400">Bitcointalk</span>,
      external: true,
      icon: (
        <img
          src={lbtcIcon2}
          alt=""
          className="w-11 h-11 rounded-full p-0.5 object-contain"
        />
      ),
    },
    { href: "/",       label: "Dashboard", icon: <LayoutDashboard className="w-4 h-4" /> },
    { href: "/miners", label: "Miners",    icon: <Users className="w-4 h-4" /> },
    { href: "/blocks", label: "Blocks",    icon: <Box className="w-4 h-4" /> },
    { href: "/stats",  label: "Statistics", icon: <BarChart3 className="w-4 h-4" /> },
    { href: "/payouts",label: "Payouts",   icon: <ArrowRightLeft className="w-4 h-4" /> },
    { href: "/start",  label: "Getting Started", icon: <Terminal className="w-4 h-4" /> },
    {
      href: "https://lbtc.forkex.life",
      label: <span className="text-blue-400">Legacycoin</span>,
      external: true,
      icon: (
        <img
          src={lbtcIcon}
          alt=""
          className="w-10 h-10 rounded-full ring-1 ring-blue-500 p-0.5 object-contain"
        />
      ),
    },
    { href: "https://forkex.life", label: "Exchange ForkEX", icon: <Users className="w-4 h-4" />, external: true },
    { href: "https://explorer.lbtc.forkex.life", label: "Explorer LBTC", icon: <LayoutDashboard className="w-4 h-4" />, external: true },
    { href: "https://wallet.forkex.life", label: "Cold Wallet", icon: <ArrowRightLeft className="w-4 h-4" />, external: true },
    { href: "https://github.com/forks-ecosystem/legacycoin-suite", label: "Miner (Linux)", icon: <Box className="w-4 h-4" />, external: true },
    {
      href: "https://github.com/legacybtc/LegacyCore/releases/tag/v1.0.36",
      label: <span className="text-green-400">Miner (WIN)</span>,
      external: true,
      icon: <Box className="w-4 h-4" />,
    },
    { href: "https://github.com/forks-ecosystem/legacycore-miner", label: "Miner (Core)", icon: <Box className="w-4 h-4" />, external: true },
    {
      href: "https://github.com/forks-ecosystem",
      label: <span className="text-blue-400">github</span>,
      external: true,
      icon: (
        <img
          src={github}
          alt=""
          className="w-12 h-12 rounded-full p-0.5 object-contain"
        />
      ),
    },
  ], []);

  const findActiveIdx = useCallback(
    () => navItems.findIndex(
      item => !item.external && (location === item.href || (location.startsWith(item.href) && item.href !== "/"))
    ),
    [navItems, location]
  );

  const focusNavItem = useCallback((index: number = 0) => {
    requestAnimationFrame(() => {
      const links = navRef.current?.querySelectorAll<HTMLAnchorElement>('a');
      const el = links?.[index];
      if (el) {
        el.focus();
        el.scrollIntoView({ block: 'nearest' });
      }
    });
  }, []);

  useEffect(() => {
    localStorage.setItem('sidebar-collapsed', JSON.stringify(isCollapsed));
  }, [isCollapsed]);

  useEffect(() => {
    const idx = findActiveIdx();
    focusNavItem(idx >= 0 ? idx : 0);
  }, [findActiveIdx, focusNavItem]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const idx = findActiveIdx();
      focusNavItem(idx >= 0 ? idx : 0);
    }, 100);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── Escape: из контента → фокус в главное меню; из меню → свернуть/развернуть ───
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || isCardOpen || isAdmin || isEmbedded) return;

      const active = document.activeElement as HTMLElement | null;
      const focusInSidebar = !!active && !!navRef.current?.contains(active);

      if (focusInSidebar) {
        setIsCollapsed(prev => !prev);
        requestAnimationFrame(() => active?.focus());
      } else {
        e.preventDefault();
        const idx = findActiveIdx();
        focusNavItem(idx >= 0 ? idx : 0);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isCardOpen, isAdmin, isEmbedded, findActiveIdx, focusNavItem]);

  const getNavLinkIndex = (): number => {
    if (!navRef.current) return -1;
    const links = navRef.current.querySelectorAll('a');
    return Array.from(links).findIndex(el => el === document.activeElement);
  };

  const focusRightPanel = () => {
    setTimeout(() => {
      const first = document.querySelector<HTMLElement>('main [data-list-item]');
      first?.focus();
    }, 50);
  };

  const handleNavKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const links = e.currentTarget.querySelectorAll('a');
      const currentIdx = getNavLinkIndex();
      const dir = e.key === 'ArrowDown' ? 1 : -1;
      const nextIdx = (currentIdx + dir + links.length) % links.length;
      (links[nextIdx] as HTMLAnchorElement)?.focus();
    }
    if (e.key === 'Home') {
      e.preventDefault();
      const links = e.currentTarget.querySelectorAll('a');
      links[0]?.focus();
    }
    if (e.key === 'End') {
      e.preventDefault();
      const links = e.currentTarget.querySelectorAll('a');
      links[links.length - 1]?.focus();
    }
    if (e.key === 'Enter') {
      const active = document.activeElement;
      if (active?.tagName === 'A' && navRef.current?.contains(active)) {
        const href = active.getAttribute('href');
        if (href === location) {
          e.preventDefault();
          const first = document.querySelector<HTMLElement>('main [data-list-item]');
          first?.focus();
        }
      }
    }
  };

  return (
    <div className="min-h-screen flex bg-background dark text-foreground">
      {!isEmbedded && !isAdmin && (
        <aside className={`hidden md:block ${isCollapsed ? 'w-16' : 'w-64'} h-screen sticky top-0 transition-[width] duration-200`}>
          <div className="flex flex-col h-full bg-card border-border">
            <div className={`p-6 border-b border-border flex items-center gap-3 ${isCollapsed ? 'justify-center p-4' : ''}`}>
              <div className="bg-primary/10 p-2 border border-primary/30 text-primary shrink-0">
                <Cpu className="w-5 h-5" />
              </div>
              {!isCollapsed && (
                <div>
                  <h1 className="font-bold text-lg leading-tight tracking-tight text-foreground font-mono">POOL</h1>
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 ${health ? 'bg-primary' : 'bg-muted-foreground animate-pulse'} rounded-none shadow-[0_0_8px_hsl(var(--primary))]`} />
                    <span className="text-xs text-muted-foreground font-mono uppercase tracking-wider">{health ? 'Network Online' : 'Connecting...'}</span>
                  </div>
                </div>
              )}
            </div>
            {isCollapsed && health && (
              <div className="flex justify-center py-3 border-b border-border">
                <div className="w-2 h-2 bg-primary rounded-none shadow-[0_0_8px_hsl(var(--primary))]" />
              </div>
            )}
            <div
              ref={navRef}
              className="flex-1 py-6 px-4 flex flex-col gap-2 overflow-y-auto"
              onKeyDown={handleNavKeyDown}
            >
              {navItems.map((item, index) => {
                const isActive = !item.external &&
                  (location === item.href ||
                    (location.startsWith(item.href) && item.href !== "/"));
                const noLeftPad = index === 0 || index === 7 || index === 14;
                const inner = (
                  <div
                    onClick={() => { closeCard(); focusRightPanel(); }}
                    className={`flex items-center gap-3 py-1 transition-colors font-mono text-sm ${isCollapsed ? 'justify-center px-0 mx-2' : noLeftPad ? 'pl-0 pr-4' : 'px-4'}`}
                  >
                    {item.icon}
                    {!isCollapsed && <span>{item.label}</span>}
                    {!isCollapsed && item.external && (
                      <span className="ml-auto text-muted-foreground text-xs">↗</span>
                    )}
                  </div>
                );

                const linkClass = `sidebar-link block focus-visible:outline-none ${isActive ? "sidebar-link-active" : ""} ${item.separator ? "mt-4 pt-4 border-t border-border" : ""}`;

                if (item.external) {
                  return (
                    <a
                      key={item.href}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={linkClass}
                    >
                      {inner}
                    </a>
                  );
                }

                return (
                  <Link key={item.href} href={item.href} className={linkClass}>
                    {inner}
                  </Link>
                );
              })}
            </div>
            <div className="p-4 border-t border-border flex items-center gap-2">
              {!isCollapsed && (
                <div className="text-xs text-muted-foreground font-mono">v1.0.36</div>
              )}
              <Button
                variant="ghost"
                size="icon"
                aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                className={`w-7 h-7 text-muted-foreground hover:text-foreground shrink-0 ${isCollapsed ? 'mx-auto' : 'ml-auto'}`}
                onClick={() => setIsCollapsed(prev => !prev)}
              >
                {isCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
              </Button>
            </div>
          </div>
        </aside>
      )}

      <main className="flex-1 flex flex-col min-w-0 max-w-full">
        <div className={`flex-1 ${isAdmin ? '' : 'p-4 md:p-8 pt-20 md:pt-8 w-full max-w-7xl mx-auto'}`}>
          {children}
        </div>
      </main>

      {!isEmbedded && !isAdmin && <CardPanel />}
    </div>
  );
}