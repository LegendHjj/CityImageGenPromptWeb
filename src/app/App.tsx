import { lazy, Suspense, useEffect, useLayoutEffect, useRef } from "react";
import {
  NavLink,
  Link,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { Layers, Search, Plus, X, ArrowRight, Columns2 } from "lucide-react";
import { useStore } from "./Store";
import { Gallery } from "../pages/Gallery";
import { Empty } from "../components/Controls";
const Detail = lazy(() => import("../pages/Detail"));
const Collections = lazy(() => import("../pages/Collections"));
const Compare = lazy(() => import("../pages/Compare"));
const Manager = lazy(() => import("../pages/Manager"));
const Library = lazy(() => import("../pages/Library"));
export default function App() {
  const { personal, update, notice, notify } = useStore();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const search = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        search.current?.focus();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => notify(""), 7000);
    return () => clearTimeout(timer);
  }, [notice]);
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <Link className="brand" to="/">
          <span className="brand-mark">
            <Layers size={36} strokeWidth={1.7} />
          </span>
          <span>Prompt Atlas</span>
        </Link>
        <nav className="primary-nav" aria-label="Main navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              isActive || location.pathname.startsWith("/prompt/")
                ? "active"
                : ""
            }
          >
            Gallery
          </NavLink>
          <NavLink to="/collections">Collections</NavLink>
          <NavLink
            to="/tools/library"
            className={({ isActive }) =>
              isActive || location.pathname === "/tools/add" ? "active" : ""
            }
          >
            Workspace
          </NavLink>
        </nav>
        <div className="search-box">
          <Search size={20} />
          <input
            ref={search}
            aria-label="Search prompts"
            placeholder={
              location.pathname.startsWith("/collections/")
                ? "Search this collection…"
                : "Search prompts and styles…"
            }
            value={params.get("search") ?? ""}
            onChange={(e) => {
              if (
                location.pathname !== "/" &&
                !location.pathname.startsWith("/collections/")
              )
                navigate(`/?search=${encodeURIComponent(e.target.value)}`);
              else {
                const next = new URLSearchParams(params);
                if (e.target.value) next.set("search", e.target.value);
                else next.delete("search");
                setParams(next, { replace: true });
              }
            }}
          />
          {params.get("search") ? (
            <button
              aria-label="Clear search"
              className="search-clear"
              onClick={() => {
                const next = new URLSearchParams(params);
                next.delete("search");
                setParams(next, { replace: true });
                search.current?.focus();
              }}
            >
              <X size={16} />
            </button>
          ) : (
            <kbd>
              {/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl"} K
            </kbd>
          )}
        </div>
        <Link
          className="button primary add-prompt"
          to="/tools/add"
          aria-label="Add prompt"
        >
          <Plus size={19} />
          <span>Add prompt</span>
        </Link>
      </header>
      <main id="main" tabIndex={-1}>
        <Suspense fallback={<p className="loading">Opening your library…</p>}>
          <Routes>
            <Route path="/" element={<Gallery />} />
            <Route path="/prompt/:slug" element={<Detail />} />
            <Route path="/collections" element={<Collections />} />
            <Route path="/collections/:id" element={<Collections />} />
            <Route path="/compare" element={<Compare />} />
            <Route path="/tools/add" element={<Manager />} />
            <Route path="/tools/library" element={<Library />} />
            <Route
              path="*"
              element={
                <Empty title="Page not found">
                  <Link to="/">Return to the library</Link>
                </Empty>
              }
            />
          </Routes>
        </Suspense>
      </main>
      <footer className="site-footer">
        <span>Prompt Atlas</span>
        <span>Image prompt library</span>
        <Link to="/tools/library">
          Manage drafts and backups
          <ArrowRight size={13} />
        </Link>
      </footer>
      {personal.compare.length > 0 && location.pathname !== "/compare" && (
        <div className="compare-tray">
          <Columns2 size={18} />
          <span>
            {personal.compare.length === 1
              ? "Select one more prompt"
              : `${personal.compare.length} selected`}
          </span>
          {personal.compare.length >= 2 && (
            <Link className="button primary" to="/compare">
              Compare
              <ArrowRight size={15} />
            </Link>
          )}
          <button
            className="icon-button"
            aria-label="Clear comparison"
            onClick={() => update((p) => ({ ...p, compare: [] }))}
          >
            <X size={16} />
          </button>
        </div>
      )}
      {notice && (
        <div className="toast" role="status">
          <span>{notice}</span>
          <button
            className="icon-button"
            aria-label="Dismiss notification"
            onClick={() => notify("")}
          >
            <X size={15} />
          </button>
        </div>
      )}
    </>
  );
}
