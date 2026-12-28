"use client";

import { Menu, Moon, Search, Sun, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { getLesson } from "@/content/curriculum";
import { useProgress } from "@/lib/progress";
import { BadgeToast } from "./badges";
import { LabPanelContext } from "./lesson-lab";
import { PlanSwitch } from "./plan";
import { SearchDialog } from "./search-dialog";
import { Sidebar } from "./sidebar";
import { Wallet } from "./wallet";

function toggleTheme() {
  const root = document.documentElement;
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  try {
    localStorage.setItem("curated:theme", next);
  } catch {
    // Theme still applies for this visit.
  }
}

const iconButton = "grid size-9 place-items-center rounded-lg text-muted hover:bg-raised hover:text-text";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { focus } = useProgress();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const [labPath, setLabPath] = useState<string | null>(null);

  const menuOpen = menuPath === pathname; // navigating closes the drawer
  const closeMenu = () => setMenuPath(null);
  // The curriculum menu is for learners, so staff pages use the full width.
  const hideSidebar = pathname.startsWith("/admin") || (focus && Boolean(getLesson(pathname.slice(1))));
  // An open lab collapses the sidebar at any width. The menu button brings it back as a drawer.
  const labOpen = labPath === pathname;
  const collapsed = labOpen && !hideSidebar;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((open) => !open);
      } else if (e.key === "Escape") {
        setMenuPath(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (pathname === "/login") return <main>{children}</main>;

  return (
    <>
      <a href="#main" className="sr-only z-50 rounded-lg bg-accent px-4 py-2 text-on-accent focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>

      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-bg px-3 sm:px-5">
        <button type="button" className={`${iconButton} ${collapsed ? "" : "lg:hidden"}`} aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} onClick={() => setMenuPath(menuOpen ? null : pathname)}>
          {menuOpen ? <X size={19} /> : <Menu size={19} />}
        </button>
        <Link href="/" className="shrink-0 rounded-md max-sm:w-5 max-sm:overflow-hidden">
          {/* <use> rather than <img> so the logo takes the text colour of the current theme. Phones only have room for its symbol. */}
          <svg viewBox="0 0 136 37" className="h-8 w-auto" role="img" aria-label="Futurense">
            <use href="/logo.svg#logo" />
          </svg>
        </Link>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="ml-auto flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm text-muted hover:text-text sm:w-64"
        >
          <Search size={16} aria-hidden />
          <span className="max-sm:sr-only">Search lessons</span>
          <kbd className="ml-auto hidden rounded border border-line bg-bg px-1.5 font-sans text-xs text-faint sm:block">⌘K</kbd>
        </button>
        <PlanSwitch />
        <button type="button" className={`${iconButton} shrink-0`} onClick={toggleTheme} aria-label="Switch between light and dark">
          <Sun size={18} className="hidden dark:block" />
          <Moon size={18} className="dark:hidden" />
        </button>
        {!pathname.startsWith("/admin") && <Wallet />}
      </header>

      {menuOpen && <div className={`fixed inset-0 top-14 z-20 bg-black/50 ${collapsed ? "" : "lg:hidden"}`} onClick={closeMenu} aria-hidden />}
      <aside
        className={`fixed bottom-0 left-0 top-14 z-20 w-72 overflow-y-auto overscroll-contain border-r border-line bg-bg ${menuOpen ? "" : collapsed ? "hidden" : "max-lg:hidden"} ${hideSidebar ? "lg:hidden" : ""}`}
      >
        <Sidebar pathname={pathname} />
      </aside>

      <main id="main" className={`pt-14 ${hideSidebar || collapsed ? "" : "lg:pl-72"}`}>
        <LabPanelContext value={{ open: labOpen, setOpen: (open) => setLabPath(open ? pathname : null) }}>{children}</LabPanelContext>
      </main>

      <BadgeToast />
      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
