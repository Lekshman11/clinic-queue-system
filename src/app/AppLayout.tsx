import { Link, NavLink, Outlet } from 'react-router-dom';
import { BrandLogo } from '../components/brand/BrandLogo';

function navLinkClass({ isActive }: { isActive: boolean }) {
  return `inline-flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-[#DCE7D7] text-[#173D36]'
      : 'text-[#4F5D57] hover:bg-[#EFECE4] hover:text-[#182320]'
  }`;
}

export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F5F2EB] text-[#182320]">
      <header className="border-b border-[#DCD8CE] bg-[#FAF8F4]/95">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" aria-label="MuraiCare Home">
            <BrandLogo tone="light" size="md" />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="flex flex-wrap items-center gap-1 sm:gap-2"
          >
            <a
              href="/#how-it-works"
              className="hidden min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium text-[#4F5D57] transition-colors hover:bg-[#EFECE4] hover:text-[#182320] md:inline-flex"
            >
              How it works
            </a>
            <a
              href="/#capabilities"
              className="hidden min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium text-[#4F5D57] transition-colors hover:bg-[#EFECE4] hover:text-[#182320] md:inline-flex"
            >
              Privacy &amp; Features
            </a>
            <NavLink to="/display" className={navLinkClass}>
              Live Queue
            </NavLink>
            <Link
              to="/login"
              className="inline-flex min-h-[44px] items-center rounded-lg bg-[#173D36] px-4 py-2 text-sm font-medium text-[#F5F2EB] transition-colors hover:bg-[#112E29]"
            >
              Staff Sign-in
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <Outlet />
      </main>

      <footer className="border-t border-[#DCD8CE] bg-[#FAF8F4]">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 text-xs text-[#4F5D57] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex flex-col gap-1">
            <BrandLogo tone="light" size="sm" showTagline />
            <p className="mt-1">
              Demo mode · Please do not enter real patient information.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-medium text-[#182320]">
            <a href="/#how-it-works" className="hover:underline">
              How it works
            </a>
            <a href="/#capabilities" className="hover:underline">
              Privacy
            </a>
            <Link to="/display" className="hover:underline">
              Live Queue
            </Link>
            <Link to="/login" className="hover:underline">
              Staff Sign-in
            </Link>
            <span className="font-normal text-[#4F5D57]">
              © 2026 MuraiCare
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
