import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import { Reveal } from '@/components/common/Reveal';
import { ImageCardGridSkeleton } from '@/components/common/Skeleton';
import { useSeo } from '@/lib/seo';
import { sb } from '@/lib/dataClient';
import { trackEvent } from '@/lib/analytics';
import type { Project, ProjectCategory } from '@/types';

const PAGE_SIZE = 6;

const PAGE_SURFACE: CSSProperties = {
  backgroundColor: '#020617',
  backgroundImage: [
    'radial-gradient(ellipse 70% 42% at 12% 6%, rgba(30, 80, 160, 0.24), transparent 62%)',
    'radial-gradient(ellipse 65% 45% at 88% 28%, rgba(91, 52, 168, 0.20), transparent 64%)',
    'radial-gradient(ellipse 75% 45% at 50% 88%, rgba(12, 74, 110, 0.16), transparent 68%)',
  ].join(', '),
  backgroundAttachment: 'fixed',
};

const HERO_SURFACE: CSSProperties = {
  backgroundImage: [
    'radial-gradient(ellipse at 5% 10%, rgba(30, 80, 160, 0.35), transparent 45%)',
    'radial-gradient(ellipse at 95% 45%, rgba(100, 45, 150, 0.32), transparent 45%)',
    'radial-gradient(ellipse at 50% 100%, rgba(0, 90, 130, 0.22), transparent 52%)',
  ].join(', '),
};

type ProjectWithDetails = Project & {
  content?: string | null;
  description?: string | null;
  client_name?: string | null;
  live_url?: string | null;
  tech_stack?: string[] | string | null;
  gallery?: string[] | null;
};

function normalizeTechStack(tech: ProjectWithDetails['tech_stack']): string[] {
  if (!tech) return [];
  if (Array.isArray(tech)) return tech.filter(Boolean);
  return tech
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function getExtraDetails(project: ProjectWithDetails): string {
  const rawExtra = (project.content || project.description || '').trim();
  const summary = (project.summary || '').trim();

  if (!rawExtra) return '';
  if (rawExtra === summary) return '';
  return rawExtra;
}

export default function Portfolio() {
  const [projects, setProjects] = useState<ProjectWithDetails[]>([]);
  const [categories, setCategories] = useState<ProjectCategory[]>([]);
  const [active, setActive] = useState<string>('all');
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [loading, setLoading] = useState(true);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  useSeo({
    title: 'Portfolio | Web, Branding & AI Projects - Maharavi Digi Solutions',
    description:
      'Explore our portfolio of website development, branding, graphic design and AI projects delivered for businesses in India and Dubai.',
    canonical: '/portfolio',
  });

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [proj, cats] = await Promise.all([
        sb()
          .from('projects')
          .select('*, project_categories(name, slug)')
          .eq('status', 'published')
          .order('sort_order'),
        sb().from('project_categories').select('*').order('sort_order'),
      ]);
      if (!mounted) return;
      if (proj.data) setProjects(proj.data as ProjectWithDetails[]);
      if (cats.data) setCategories(cats.data);
      setLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const filtered = useMemo(
    () =>
      active === 'all'
        ? projects
        : projects.filter((p) => p.project_categories?.slug === active),
    [active, projects]
  );

  const toggleExpand = (project: ProjectWithDetails) => {
    const id = String(project.id);
    const willExpand = !expandedIds[id];

    setExpandedIds((prev) => ({
      ...prev,
      [id]: willExpand,
    }));

    if (willExpand) {
      trackEvent('portfolio_project_expand', {
        project_slug: project.slug,
      });
    }
  };

  return (
    <div
      className="relative overflow-x-clip pt-16 text-coolwhite"
      style={PAGE_SURFACE}
    >
      {/* HERO SECTION */}
      <section
        className="relative overflow-hidden border-b border-white/[0.08] py-12 md:py-16"
        style={HERO_SURFACE}
      >
        <div className="container-pro relative z-10 text-center">
          <Reveal>
            <span className="section-eyebrow">Our Work</span>

            <h1 className="mx-auto max-w-3xl text-2xl font-semibold text-coolwhite md:text-5xl">
              Work that speaks for itself.
            </h1>
          </Reveal>
        </div>
      </section>

      {/* FILTER & PROJECTS GRID */}
      <section className="py-16">
        <div className="container-pro">
          <div
            className="flex flex-wrap justify-center gap-2.5"
            role="tablist"
            aria-label="Filter projects by category"
          >
            <button
              type="button"
              onClick={() => {
                setActive('all');
                setVisible(PAGE_SIZE);
              }}
              className={`rounded-full px-5 py-2 text-sm font-medium transition-colors ${
                active === 'all'
                  ? 'bg-cyan-accent text-midnight-deep'
                  : 'border border-white/[0.08] bg-[#060d24]/80 text-muted-text backdrop-blur-md hover:border-cyan-300/35 hover:text-coolwhite'
              }`}
              role="tab"
              aria-selected={active === 'all'}
            >
              All
            </button>
            {categories.map((c) => (
              <button
                type="button"
                key={c.id}
                onClick={() => {
                  setActive(c.slug);
                  setVisible(PAGE_SIZE);
                }}
                className={`rounded-full px-5 py-2 text-sm font-medium transition-colors ${
                  active === c.slug
                    ? 'bg-cyan-accent text-midnight-deep'
                    : 'border border-white/[0.08] bg-[#060d24]/80 text-muted-text backdrop-blur-md hover:border-cyan-300/35 hover:text-coolwhite'
                }`}
                role="tab"
                aria-selected={active === c.slug}
              >
                {c.name}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="mt-12">
              <ImageCardGridSkeleton />
            </div>
          ) : filtered.length === 0 ? (
            <p className="mt-16 text-center text-muted-text">
              No projects in this category yet — check back soon.
            </p>
          ) : (
            <div className="mt-12 grid items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filtered.slice(0, visible).map((p, i) => {
                const id = String(p.id);
                const isExpanded = Boolean(expandedIds[id]);
                const techList = normalizeTechStack(p.tech_stack);
                const extraDetails = getExtraDetails(p);
                const hasExtraSections =
                  Boolean(p.client_name) ||
                  Boolean(extraDetails) ||
                  techList.length > 0 ||
                  (Array.isArray(p.gallery) && p.gallery.length > 0) ||
                  Boolean(p.live_url);

                return (
                  <Reveal key={p.id} delay={(i % PAGE_SIZE) * 0.05}>
                    <article className="card-surface group flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#060d24]/80 backdrop-blur-md transition-all duration-300 hover:border-cyan-300/35 hover:bg-[#091332]/90">
                      <div className="relative aspect-[4/3] overflow-hidden bg-surface">
                        {p.cover_image ? (
                          <img
                            src={p.cover_image}
                            alt={`${p.title} project cover`}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center bg-gradient-to-br from-royal/50 to-surface text-muted-text">
                            {p.title.charAt(0)}
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#020617]/90 via-transparent opacity-80" />
                        {p.project_categories && (
                          <span className="absolute bottom-3 left-4 rounded-full border border-white/[0.08] bg-[#020617]/80 px-3 py-1 text-[11px] text-cyan-300 backdrop-blur-sm">
                            {p.project_categories.name}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col p-6">
                        <h3 className="font-display text-lg font-semibold text-coolwhite">
                          {p.title}
                        </h3>

                        {p.summary && (
                          <p
                            className={`mt-2 text-sm text-muted-text ${
                              isExpanded ? 'leading-relaxed text-coolwhite/90' : 'line-clamp-2'
                            }`}
                          >
                            {p.summary}
                          </p>
                        )}

                        {isExpanded && hasExtraSections && (
                          <div className="mt-4 space-y-4 border-t border-white/10 pt-4 text-sm text-coolwhite/90">
                            {p.client_name && (
                              <p className="text-xs text-muted-text">
                                <span className="font-semibold text-coolwhite">
                                  Client:
                                </span>{' '}
                                {p.client_name}
                              </p>
                            )}

                            {extraDetails && (
                              <div className="whitespace-pre-line leading-relaxed">
                                {extraDetails}
                              </div>
                            )}

                            {techList.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {techList.map((item) => (
                                  <span
                                    key={item}
                                    className="rounded-full border border-white/10 bg-[#020617]/80 px-2.5 py-0.5 text-[11px] text-cyan-200"
                                  >
                                    {item}
                                  </span>
                                ))}
                              </div>
                            )}

                            {Array.isArray(p.gallery) && p.gallery.length > 0 && (
                              <div className="grid grid-cols-2 gap-2">
                                {p.gallery.map((imgUrl, idx) => (
                                  <img
                                    key={`${imgUrl}-${idx}`}
                                    src={imgUrl}
                                    alt={`${p.title} gallery ${idx + 1}`}
                                    loading="lazy"
                                    className="h-28 w-full rounded-lg border border-white/10 object-cover"
                                  />
                                ))}
                              </div>
                            )}

                            {p.live_url && (
                              <div>
                                <a
                                  href={p.live_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 underline-offset-4 hover:underline"
                                >
                                  Visit Live Project <ExternalLink size={13} />
                                </a>
                              </div>
                            )}
                          </div>
                        )}

                        <div className="mt-4">
                          <button
                            type="button"
                            onClick={() => toggleExpand(p)}
                            aria-expanded={isExpanded}
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-cyan-300 transition-colors hover:text-cyan-200"
                          >
                            {isExpanded ? (
                              <>
                                Show Less <ChevronUp size={16} />
                              </>
                            ) : (
                              <>
                                Read More <ChevronDown size={16} />
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          )}

          {visible < filtered.length && (
            <div className="mt-10 text-center">
              <button
                type="button"
                onClick={() => setVisible((v) => v + PAGE_SIZE)}
                className="btn-secondary"
              >
                Load More
              </button>
            </div>
          )}
        </div>
      </section>

      {/* CTA SECTION */}
      <section className="pb-24 pt-10">
        <div className="container-pro">
          <Reveal>
            <div
              className="relative overflow-hidden rounded-3xl border border-white/[0.12] bg-cover bg-center bg-no-repeat p-10 text-center md:p-14"
              style={{
                backgroundImage: `
                  linear-gradient(
                    135deg,
                    rgba(2, 6, 23, 0.84),
                    rgba(15, 23, 42, 0.72),
                    rgba(30, 58, 138, 0.42)
                  ),
                  url('https://ufsyeptkkrmeevlhcqmp.supabase.co/storage/v1/object/public/media/uploads/1798020459342-about.png')
                `,
              }}
            >
              <h2 className="relative z-10 font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl md:text-4xl">
                Want results like these?
              </h2>
              <div className="relative z-10 mt-8">
                <Link
                  to="/contact"
                  className="btn-primary inline-flex items-center gap-2 !text-white"
                >
                  Start Your Project <ArrowRight size={17} />
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}