import { useEffect, useState, type CSSProperties } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, AlertCircle, Wrench, ChevronDown } from 'lucide-react';
import { Reveal, SectionHeading } from '@/components/common/Reveal';
import { Skeleton } from '@/components/common/Skeleton';
import { useSeo, serviceSchema, breadcrumbSchema, faqSchema } from '@/lib/seo';
import { sb } from '@/lib/dataClient';
import { trackEvent } from '@/lib/analytics';
import NotFound from './NotFound';
import type { Service, Project, Faq } from '@/types';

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

export default function ServiceDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [service, setService] = useState<Service | null>(null);
  const [related, setRelated] = useState<Project[]>([]);
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [allServices, setAllServices] = useState<Service[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setLoaded(false);
    (async () => {
      const [svc, proj, fq, all] = await Promise.all([
        sb().from('services').select('*').eq('slug', slug).eq('status', 'published').maybeSingle(),
        slug
          ? sb()
              .from('projects')
              .select('*, project_categories(name, slug)')
              .eq('status', 'published')
              .limit(3)
          : Promise.resolve({ data: [] as Project[] }),
        sb()
          .from('faqs')
          .select('*')
          .eq('status', 'published')
          .in('scope', [slug ?? '', 'home'])
          .order('sort_order')
          .limit(6),
        sb().from('services').select('id, slug, title, category').eq('status', 'published').order('sort_order'),
      ]);
      setService((svc.data as Service) ?? null);
      if (svc.data) trackEvent('service_page_view', { service_slug: slug });
      setRelated((proj.data as Project[]) ?? []);
      setFaqs((fq.data as Faq[]) ?? []);
      setAllServices((all.data as Service[]) ?? []);
      setLoaded(true);
    })();
  }, [slug]);

  useSeo({
    title: service?.seo_title || service?.title || 'Service',
    description: service?.seo_description || service?.short_description || '',
    canonical: `/services/${slug}`,
    ogImage: service?.cover_image || undefined,
    schema: service
      ? [
          serviceSchema(service.title, service.short_description ?? ''),
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Services', path: '/services' },
            { name: service.title, path: `/services/${service.slug}` },
          ]),
          ...(faqs.length ? [faqSchema(faqs)] : []),
        ]
      : undefined,
  });

  if (!loaded) {
    return (
      <div className="min-h-screen pt-24 text-coolwhite" style={PAGE_SURFACE}>
        <div className="container-pro max-w-4xl" role="status" aria-label="Loading service">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="mt-7 h-12 w-2/3" />
          <Skeleton className="mt-5 h-5 w-full max-w-2xl" />
          <Skeleton className="mt-2 h-5 w-5/6 max-w-2xl" />
          <Skeleton className="mt-8 h-12 w-48" />
        </div>
      </div>
    );
  }
  if (!service) return <NotFound />;

  const others = allServices.filter((s) => s.id !== service.id).slice(0, 4);

  return (
    <div
      className="relative overflow-x-clip pt-16 text-coolwhite"
      style={PAGE_SURFACE}
    >
      {/* HERO SECTION */}
      <section
        className="relative overflow-hidden border-b border-white/[0.08] py-16 md:py-24"
        style={HERO_SURFACE}
      >
        <div className="container-pro relative z-10">
          <Reveal>
            <nav aria-label="Breadcrumb" className="text-xs text-muted-text">
              <Link to="/" className="transition-colors hover:text-cyan-300">
                Home
              </Link>{' '}
              /{' '}
              <Link to="/services" className="transition-colors hover:text-cyan-300">
                Services
              </Link>{' '}
              / <span className="text-coolwhite">{service.title}</span>
            </nav>
            <h1 className="mt-6 max-w-3xl text-3xl font-semibold text-coolwhite md:text-5xl">
              {service.title}
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-text">
              {service.short_description}
            </p>
            <Link
              to="/contact"
              onClick={() =>
                trackEvent('cta_click', {
                  location: 'service_detail',
                  label: 'enquire_service',
                  service_slug: service.slug,
                })
              }
              className="btn-primary mt-8 inline-flex items-center gap-2 !text-white"
            >
              Enquire About This Service <ArrowRight size={17} />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* SERVICE DETAILS */}
      <section className="border-b border-white/[0.06] py-16">
        <div className="container-pro grid items-start gap-10 lg:grid-cols-5">
          <Reveal className="space-y-12 lg:col-span-3">
            <div>
              <h2 className="text-2xl font-semibold text-coolwhite">Service Overview</h2>
              <p className="mt-4 leading-relaxed text-muted-text">{service.description}</p>
            </div>

            <div>
              <h2 className="text-2xl font-semibold text-coolwhite">Problems We Solve</h2>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {(service.problems_solved as string[]).map((p) => (
                  <li
                    key={p}
                    className="flex items-start gap-2.5 rounded-xl border border-white/[0.06] bg-[#060d24]/65 px-4 py-3 text-sm text-muted-text backdrop-blur-sm"
                  >
                    <AlertCircle size={17} className="mt-0.5 shrink-0 text-violet-300" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="text-2xl font-semibold text-coolwhite">What You Get</h2>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {(service.features as string[]).map((f) => (
                  <li
                    key={f}
                    className="flex items-start gap-2.5 rounded-xl border border-white/[0.06] bg-[#060d24]/65 px-4 py-3 text-sm text-muted-text backdrop-blur-sm"
                  >
                    <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-cyan-300" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="text-2xl font-semibold text-coolwhite">Benefits</h2>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {(service.benefits as string[]).map((b) => (
                  <li
                    key={b}
                    className="flex items-start gap-2.5 rounded-xl border border-white/[0.06] bg-[#060d24]/65 px-4 py-3 text-sm text-muted-text backdrop-blur-sm"
                  >
                    <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-cyan-300" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="space-y-6 lg:col-span-2">
            <div className="card-surface rounded-2xl border border-white/[0.08] bg-[#060d24]/80 p-6 backdrop-blur-md">
              <h3 className="flex items-center gap-2 font-semibold text-coolwhite">
                <Wrench size={17} className="text-cyan-300" /> Tools &amp; Technologies
              </h3>
              <div className="mt-4 flex flex-wrap gap-2">
                {(service.tools as string[]).map((t) => (
                  <span
                    key={t}
                    className="rounded-full border border-white/[0.08] bg-[#091332]/85 px-3.5 py-1.5 text-xs text-muted-text"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <div className="card-surface rounded-2xl border border-white/[0.08] bg-[#060d24]/80 p-6 backdrop-blur-md">
              <h3 className="font-semibold text-coolwhite">Working Process</h3>
              <ol className="mt-4 space-y-4">
                {(service.process as { step: string; detail: string }[]).map((p, i) => (
                  <li key={p.step} className="flex gap-3.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-cyan-400/25 bg-cyan-500/10 text-xs font-bold text-cyan-300">
                      {i + 1}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-coolwhite">{p.step}</p>
                      <p className="mt-0.5 text-xs text-muted-text">{p.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </Reveal>
        </div>
      </section>

      {/* RELEVANT PROJECTS */}
      {related.length > 0 && (
        <section className="border-b border-white/[0.06] bg-[#03081c]/70 py-16">
          <div className="container-pro">
            <SectionHeading title="Relevant Projects" />
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {related.map((p) => (
                <Reveal key={p.id}>
                  <Link
                    to={`/portfolio/${p.slug}`}
                    className="card-surface group block overflow-hidden rounded-2xl border border-white/[0.08] bg-[#060d24]/85 transition-all duration-300 hover:-translate-y-1 hover:border-cyan-300/35"
                  >
                    <div className="aspect-[16/10] overflow-hidden bg-surface">
                      {p.cover_image && (
                        <img
                          src={p.cover_image}
                          alt={p.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      )}
                    </div>
                    <div className="p-5">
                      <h3 className="font-semibold text-coolwhite">{p.title}</h3>
                      <p className="mt-1 line-clamp-2 text-sm text-muted-text">{p.summary}</p>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQS */}
      {faqs.length > 0 && (
        <section className="border-b border-white/[0.06] py-16">
          <div className="container-pro max-w-3xl">
            <SectionHeading title="FAQs" />
            <div className="mt-10 space-y-3">
              {faqs.map((f) => (
                <details
                  key={f.id}
                  className="card-surface group rounded-2xl border border-white/[0.08] bg-[#060d24]/80 px-6 py-5 backdrop-blur-md transition-colors open:border-cyan-300/25"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-coolwhite [&::-webkit-details-marker]:hidden">
                    {f.question}
                    <ChevronDown
                      size={18}
                      className="shrink-0 text-cyan-300/80 transition-transform duration-200 group-open:rotate-180"
                    />
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-muted-text">{f.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* RELATED SERVICES */}
      {others.length > 0 && (
        <section className="py-16">
          <div className="container-pro">
            <SectionHeading title="Related Services" />
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {others.map((s) => (
                <Reveal key={s.id}>
                  <Link
                    to={`/services/${s.slug}`}
                    className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#060d24]/80 px-5 py-4 text-sm font-medium text-coolwhite backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-cyan-300/35 hover:bg-[#091332]/90 hover:text-cyan-300"
                  >
                    <span>{s.title}</span>
                    <ArrowRight size={15} />
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA SECTION */}
      <section className="pb-24 pt-6">
        <div className="container-pro">
          <Reveal>
            <div
              className="relative overflow-hidden rounded-3xl border border-white/[0.12] bg-cover bg-center p-10 text-center md:p-14"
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
              <h2 className="font-display text-3xl font-semibold tracking-tight text-white md:text-4xl">
                Interested in {service.title}?
              </h2>
              <Link
                to="/contact"
                className="btn-primary mt-8 inline-flex items-center gap-2 !text-white"
              >
                Start a Project <ArrowRight size={17} />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}