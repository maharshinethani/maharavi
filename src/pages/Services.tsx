import { useEffect, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, ChevronDown } from 'lucide-react';
import { Reveal, SectionHeading } from '@/components/common/Reveal';
import { CardGridSkeleton } from '@/components/common/Skeleton';
import { useSeo, faqSchema } from '@/lib/seo';
import { sb } from '@/lib/dataClient';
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

export default function Services() {
  const [services, setServices] = useState<Service[]>([]);
  const [featured, setFeatured] = useState<Project[]>([]);
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [loading, setLoading] = useState(true);

  useSeo({
    title: 'Digital & AI Services | Maharavi Digi Solutions',
    description:
      'Website development, logo designing, brand identity, print design, SEO and AI video, calling and working agents — all services by Maharavi Digi Solutions.',
    canonical: '/services',
    schema: faqSchema(
      faqs.filter((f) => f.scope === 'services' || f.scope === 'home')
    ),
  });

  useEffect(() => {
    (async () => {
      const [svc, proj, fq] = await Promise.all([
        sb()
          .from('services')
          .select('*')
          .eq('status', 'published')
          .order('sort_order'),

        sb()
          .from('projects')
          .select('*, project_categories(name, slug)')
          .eq('status', 'published')
          .eq('featured', true)
          .limit(3),

        sb()
          .from('faqs')
          .select('*')
          .eq('status', 'published')
          .in('scope', ['home', 'services'])
          .order('sort_order'),
      ]);

      if (svc.data) setServices(svc.data);
      if (proj.data) setFeatured(proj.data);
      if (fq.data) setFaqs(fq.data);

      setLoading(false);
    })();
  }, []);

  const digital = services.filter((s) => s.category === 'digital');
  const ai = services.filter((s) => s.category === 'ai');

  const process = [
    {
      t: 'Discovery',
      d: 'Goals, audience and scope defined together.',
    },
    {
      t: 'Proposal',
      d: 'Detailed plan, timeline and transparent quote.',
    },
    {
      t: 'Build',
      d: 'Design and development with regular check-ins.',
    },
    {
      t: 'Launch & Support',
      d: 'Deployment, handover and ongoing support.',
    },
  ];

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
            <span className="section-eyebrow">Our Services</span>

            <h1 className="mx-auto max-w-3xl text-2xl font-semibold text-coolwhite md:text-5xl">
              Everything your business needs to win online.
            </h1>
          </Reveal>
        </div>
      </section>

      {/* DIGITAL & AI SERVICES */}
      {loading ? (
        <div className="container-pro py-14">
          <CardGridSkeleton count={6} />
        </div>
      ) : (
        [
          {
            label: 'Digital Solutions',
            intro:
              'Websites, brands and search visibility — the foundation of your online presence.',
            items: digital,
            hoverBorder: 'hover:border-cyan-300/35',
            iconTone: 'border-cyan-400/20 bg-cyan-500/10 text-cyan-300',
          },
          {
            label: 'AI Solutions',
            intro:
              'Intelligent voice and workflow agents that automate and scale your business.',
            items: ai,
            hoverBorder: 'hover:border-violet-300/35',
            iconTone: 'border-violet-400/20 bg-violet-500/10 text-violet-200',
          },
        ].map((group) => (
          <section
            key={group.label}
            className="border-b border-white/[0.06] py-16"
            aria-label={group.label}
          >
            <div className="container-pro">
              <SectionHeading title={group.label} subtitle={group.intro} />

              <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((s, i) => (
                  <Reveal key={s.id} delay={i * 0.05}>
                    <Link
                      to={`/services/${s.slug}`}
                      className={`card-surface group block h-full rounded-2xl border border-white/[0.08] bg-[#060d24]/80 p-7 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:bg-[#091332]/90 ${group.hoverBorder}`}
                    >
                      <span
                        className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border transition-colors duration-300 ${group.iconTone}`}
                      >
                        {s.category === 'ai' ? (
                          <Sparkles size={19} />
                        ) : (
                          <ArrowRight size={19} className="rotate-45" />
                        )}
                      </span>

                      <h3 className="mt-5 font-display text-lg font-semibold text-coolwhite">
                        {s.title}
                      </h3>

                      <p className="mt-2 text-sm leading-relaxed text-muted-text">
                        {s.short_description}
                      </p>

                      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-cyan-300/90">
                        Learn More
                        <ArrowRight
                          size={14}
                          className="transition-transform duration-300 group-hover:translate-x-1"
                        />
                      </span>
                    </Link>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        ))
      )}

      {/* WORKING PROCESS */}
      <section className="border-b border-white/[0.06] bg-[#03081c]/70 py-16">
        <div className="container-pro">
          <SectionHeading eyebrow="How We Work" title="Our Working Process" />

          <div className="mt-12 grid gap-5 md:grid-cols-4">
            {process.map((p, i) => (
              <Reveal key={p.t} delay={i * 0.07}>
                <div className="card-surface h-full rounded-2xl border border-white/[0.08] bg-[#070f29]/80 p-6 backdrop-blur-md transition-colors hover:border-cyan-300/25">
                  <span className="font-display text-2xl font-semibold tracking-tight text-cyan-300/65">
                    0{i + 1}
                  </span>

                  <h3 className="mt-3 font-semibold text-coolwhite">{p.t}</h3>

                  <p className="mt-2 text-sm leading-relaxed text-muted-text">
                    {p.d}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED PROJECTS */}
    

      {/* FAQ */}
      {faqs.length > 0 && (
        <section className="py-16">
          <div className="container-pro max-w-3xl">
            <SectionHeading title="Common Questions" />

            <div className="mt-10 space-y-3">
              {faqs.map((f) => (
                <details
                  key={f.id}
                  className="card-surface group rounded-2xl border border-white/[0.08] bg-[#060d24]/80 px-6 py-5 transition-colors open:border-cyan-300/25"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-coolwhite [&::-webkit-details-marker]:hidden">
                    {f.question}

                    <ChevronDown
                      size={18}
                      className="shrink-0 text-cyan-300/80 transition-transform duration-200 group-open:rotate-180"
                    />
                  </summary>

                  <p className="mt-3 text-sm leading-relaxed text-muted-text">
                    {f.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA SECTION */}
      <section className="pb-24 pt-10">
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
                Ready to start your project?
              </h2>

              <Link
                to="/contact"
                className="btn-primary mt-8 inline-flex items-center gap-2 !text-white"
              >
                Get a Free Quote
                <ArrowRight size={17} />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}