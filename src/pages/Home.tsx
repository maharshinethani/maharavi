import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles, Globe2, ChevronDown, Star, Newspaper } from 'lucide-react';
import { Reveal, SectionHeading } from '@/components/common/Reveal';
import { useSiteSettings } from '@/lib/useSiteSettings';
import { useSeo, organizationSchema, websiteSchema, faqSchema } from '@/lib/seo';
import { sb } from '@/lib/dataClient';
import { trackEvent } from '@/lib/analytics';
import type { Service, Project, Faq, Testimonial, BlogPost as BlogPostType } from '@/types';

const SECTION_SURFACE: CSSProperties = {
  backgroundColor: '#020617',
  backgroundImage: [
    'radial-gradient(ellipse 70% 42% at 12% 6%, rgba(30, 80, 160, 0.24), transparent 62%)',
    'radial-gradient(ellipse 65% 45% at 88% 28%, rgba(91, 52, 168, 0.20), transparent 64%)',
    'radial-gradient(ellipse 75% 45% at 50% 88%, rgba(12, 74, 110, 0.16), transparent 68%)',
  ].join(', '),
  backgroundAttachment: 'fixed',
};

function useCountUp(target: number, active: boolean) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const start = performance.now();
    const duration = 1600;
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, active]);
  return value;
}

function Counter({ label, value, suffix = '' }: { label: string; value: number; suffix?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setActive(true),
      { threshold: 0.4 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  const count = useCountUp(value, active);
  return (
    <div ref={ref} className="card-surface p-8 text-center">
      <p className="font-display text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-accent to-lavender-soft">
        {count}{suffix}
      </p>
      <p className="mt-2 text-sm text-muted-text">{label}</p>
    </div>
  );
}

// ✅ Custom hook to track viewport for particle density
function useViewportSize() {
  const [size, setSize] = useState({ isMobile: false, isTablet: false });

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      setSize({
        isMobile: width < 768,
        isTablet: width >= 768 && width < 1024,
      });
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return size;
}

// ✅ 3D Moving Particles Background (White Particles)
function HeroParticles() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const { isMobile, isTablet } = useViewportSize();

  useEffect(() => {
    const currentMount = mountRef.current;
    if (!currentMount) return;

    const particleCount = isMobile ? 500 : isTablet ? 1000 : 1800;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      75,
      currentMount.clientWidth / Math.max(currentMount.clientHeight, 1),
      0.1,
      1000
    );
    camera.position.z = 120;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    currentMount.appendChild(renderer.domElement);

    const geometry = new THREE.BufferGeometry();
    const vertices: number[] = [];
    const sizes: number[] = [];
    const colors: number[] = [];

    const whiteColor = new THREE.Color('#ffffff');

    for (let i = 0; i < particleCount; i++) {
      const x = (Math.random() - 0.5) * 2000;
      const y = (Math.random() - 0.5) * 2000;
      const z = (Math.random() - 0.5) * 2000;
      vertices.push(x, y, z);
      sizes.push(Math.random() * 22 + 4);
      colors.push(whiteColor.r, whiteColor.g, whiteColor.b);
    }

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    const material = new THREE.ShaderMaterial({
      uniforms: {
        pointTexture: {
          value: new THREE.TextureLoader().load(
            'https://threejs.org/examples/textures/sprites/circle.png'
          ),
        },
      },
      vertexShader: `
        attribute float size;
        attribute vec3 color;
        varying vec3 vColor;
        void main() {
          vColor = color;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * (300.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        uniform sampler2D pointTexture;
        void main() {
          gl_FragColor = vec4(vColor, texture2D(pointTexture, gl_PointCoord).a * 0.85);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const particles = new THREE.Points(geometry, material);
    scene.add(particles);

    let animationFrameId = 0;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      particles.rotation.x += 0.0015;
      particles.rotation.y += 0.0025;
      renderer.render(scene, camera);
    };
    animate();

    const onWindowResize = () => {
      if (!currentMount) return;
      camera.aspect = currentMount.clientWidth / Math.max(currentMount.clientHeight, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    };

    window.addEventListener('resize', onWindowResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', onWindowResize);
      if (renderer.domElement.parentNode === currentMount) {
        currentMount.removeChild(renderer.domElement);
      }
      scene.remove(particles);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [isMobile, isTablet]);

  return (
    <div
      ref={mountRef}
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
      aria-hidden="true"
    />
  );
}

// ✅ Blue, Cyan & Indigo Ambient Gradient Blobs
function GradientBlobs() {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      <motion.div
        animate={{ x: [0, 35, -15, 0], y: [0, 25, -10, 0], scale: [1, 1.08, 0.96, 1] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-gradient-to-br from-indigo-600/30 via-blue-600/20 to-transparent blur-[110px] sm:h-[28rem] sm:w-[28rem] sm:blur-[130px]"
      />
      <motion.div
        animate={{ x: [0, -30, 20, 0], y: [0, 30, -20, 0], scale: [1, 0.95, 1.1, 1] }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -right-24 top-1/4 h-72 w-72 rounded-full bg-gradient-to-bl from-cyan-400/25 via-blue-500/20 to-indigo-700/15 blur-[110px] sm:h-[26rem] sm:w-[26rem] sm:blur-[135px]"
      />
      <motion.div
        animate={{ x: [0, 25, -20, 0], y: [0, -25, 15, 0], scale: [1, 1.06, 0.98, 1] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -bottom-28 left-1/4 h-80 w-80 rounded-full bg-gradient-to-tr from-indigo-700/25 via-cyan-500/20 to-blue-600/15 blur-[120px] sm:h-[30rem] sm:w-[30rem] sm:blur-[140px]"
      />
    </div>
  );
}

// ✅ Offline/CORS-safe procedural Earth texture fallback
function createFallbackEarthTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const ocean = ctx.createLinearGradient(0, 0, 0, canvas.height);
  ocean.addColorStop(0, '#0b1836');
  ocean.addColorStop(0.5, '#122a5c');
  ocean.addColorStop(1, '#081229');
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = 'rgba(125, 211, 252, 0.12)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= canvas.width; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y <= canvas.height; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  ctx.fillStyle = '#2d4b8e';
  const blobs = [
    [190, 175, 70, 45],
    [235, 250, 45, 75],
    [515, 150, 42, 30],
    [525, 235, 52, 68],
    [665, 175, 110, 58],
    [690, 235, 32, 35],
    [805, 320, 48, 28],
  ];
  for (const [cx, cy, rx, ry] of blobs) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ✅ Realistic 3D Globe with axial tilt, atmosphere glow & center M monogram
function HeroGlobe() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const { isMobile } = useViewportSize();

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 520;
    const height = container.clientHeight || 520;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.z = 3.2;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const globeGroup = new THREE.Group();
    globeGroup.rotation.z = THREE.MathUtils.degToRad(23.5);
    scene.add(globeGroup);

    const fallbackTex = createFallbackEarthTexture();
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');

    const earthMaterial = new THREE.MeshPhongMaterial({
      map: fallbackTex,
      specular: new THREE.Color('#38bdf8'),
      shininess: 18,
    });

    const earthMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 64), earthMaterial);
    globeGroup.add(earthMesh);

    let loadedEarthTex: THREE.Texture | null = null;
    loader.load(
      'https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg',
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        loadedEarthTex = tex;
        earthMaterial.map = tex;
        earthMaterial.needsUpdate = true;
        fallbackTex.dispose();
      },
      undefined,
      () => {
        // Keep procedural fallback texture
      }
    );

    const atmosphereMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.68 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.0);
          gl_FragColor = vec4(0.22, 0.74, 0.97, 1.0) * intensity * 0.85;
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
    });
    const atmosphere = new THREE.Mesh(new THREE.SphereGeometry(1.09, 48, 48), atmosphereMat);
    globeGroup.add(atmosphere);

    const ambient = new THREE.AmbientLight('#93c5fd', 0.55);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight('#ffffff', 1.8);
    keyLight.position.set(4, 2.5, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#38bdf8', 0.85);
    rimLight.position.set(-4, -1.5, -3);
    scene.add(rimLight);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      earthMesh.rotation.y += isMobile ? 0.0025 : 0.0035;
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 520;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      earthMesh.geometry.dispose();
      earthMaterial.dispose();
      atmosphere.geometry.dispose();
      atmosphereMat.dispose();
      fallbackTex.dispose();
      loadedEarthTex?.dispose();
      renderer.dispose();
    };
  }, [isMobile]);

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[520px]" aria-hidden="true">
      <div
        className="pointer-events-none absolute inset-4 rounded-full blur-2xl"
        style={{
          background:
            'radial-gradient(circle, rgba(56,189,248,0.22) 0%, rgba(79,70,229,0.14) 55%, transparent 75%)',
        }}
      />
      <div ref={mountRef} className="h-full w-full" />

      <motion.div
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
        initial={{ opacity: 0, scale: 0.7 }}
        animate={{ opacity: 1, scale: 1, y: [0, -8, 0] }}
        transition={{
          opacity: { duration: 0.8, delay: 0.25 },
          scale: { duration: 0.8, delay: 0.25 },
          y: { duration: 5, repeat: Infinity, ease: 'easeInOut' },
        }}
      >
        <span
          className="font-display font-bold text-[6.5rem] md:text-[8.5rem] leading-none select-none"
          style={{
            background: 'linear-gradient(135deg, #f7e8b0 0%, #d4a94a 35%, #8a6a1f 60%, #f0d78a 100%)',
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
            filter: 'drop-shadow(0 8px 28px rgba(2,6,23,0.75))',
          }}
        >
          M
        </span>
      </motion.div>
    </div>
  );
}

const HERO_HIGHLIGHTS = [
  { icon: Globe2, label: 'Web, Apps & Brand Systems' },
  { icon: Sparkles, label: 'Intelligent AI Solutions' },
];

export default function Home() {
  const { settings } = useSiteSettings();
  const [services, setServices] = useState<Service[]>([]);
  const [featured, setFeatured] = useState<Project[]>([]);
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [posts, setPosts] = useState<BlogPostType[]>([]);
  const [openFaq, setOpenFaq] = useState<string | null>(null);

  useSeo({
    title: 'Maharavi Digi Solutions | Digital Agency in India',
    description:
      'Creative digital solutions and intelligent AI experiences. Website development, branding, SEO and AI solutions for businesses in India and Dubai.',
    canonical: '/',
    schema: [
      organizationSchema('Maharavi Digi Solutions'),
      websiteSchema('Maharavi Digi Solutions'),
      faqSchema(faqs.filter((f) => f.scope === 'home')),
    ],
  });

  useEffect(() => {
    (async () => {
      const [svc, proj, fq, tst, blg] = await Promise.all([
        sb().from('services').select('*').eq('status', 'published').order('sort_order'),
        sb().from('projects').select('*, project_categories(name, slug)').eq('status', 'published').eq('featured', true).order('sort_order').limit(6),
        sb().from('faqs').select('*').eq('status', 'published').eq('scope', 'home').order('sort_order'),
        sb().from('testimonials').select('*').eq('status', 'published').order('sort_order').limit(6),
        sb()
          .from('blog_posts')
          .select('*, blog_categories(name, slug)')
          .eq('status', 'published')
          .order('published_at', { ascending: false, nullsFirst: false })
          .limit(3),
      ]);
      if (svc.data) setServices(svc.data);
      if (proj.data) setFeatured(proj.data);
      if (fq.data) setFaqs(fq.data);
      if (tst.data) setTestimonials(tst.data);
      if (blg.data) setPosts(blg.data);
    })();
  }, []);

  const digital = services.filter((s) => s.category === 'digital');
  const ai = services.filter((s) => s.category === 'ai');
  const c = settings.counters;

  return (
    <div className="overflow-x-clip text-coolwhite">
      {/* HERO (UNCHANGED) */}
      <section className="relative overflow-hidden pt-28 pb-20 md:pt-24 md:pb-24">
        <div className="absolute inset-0 bg-radial-hero pointer-events-none" aria-hidden="true" />
        <GradientBlobs />
        <HeroParticles />
        <div className="container-pro relative z-10 grid items-center gap-14 lg:grid-cols-2">
          <div>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="section-eyebrow"
            >
              Innovate. Design. Deliver.
            </motion.p>
            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.7 }}
              className="text-4xl md:text-5xl lg:text-6xl font-semibold text-coolwhite"
            >
              We Build Digital Experiences That{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-accent to-lavender-soft">Matter.</span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.7 }}
              className="mt-6 max-w-xl text-muted-text leading-relaxed"
            >
              From powerful websites to unforgettable brand identities and intelligent AI
              solutions, we turn ambitious ideas into exceptional digital experiences.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.7 }}
              className="mt-6 flex flex-wrap gap-3"
            >
              {HERO_HIGHLIGHTS.map(({ icon: Icon, label }) => (
                <span key={label} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-lavender-soft">
                  <Icon size={14} className="text-cyan-accent" />
                  {label}
                </span>
              ))}
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.7 }}
              className="mt-9 flex flex-wrap gap-4"
            >
              <Link to="/contact" onClick={() => trackEvent('cta_click', { location: 'home_hero', label: 'start_project' })} className="btn-primary">
                Start a Project <ArrowRight size={17} />
              </Link>
              <Link to="/portfolio" onClick={() => trackEvent('cta_click', { location: 'home_hero', label: 'explore_work' })} className="btn-secondary">
                Explore Our Work
              </Link>
            </motion.div>
          </div>
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1 }}
          >
            <HeroGlobe />
          </motion.div>
        </div>

        {/* COUNTERS */}
        <section className="pt-20 pb-5" aria-label="Agency statistics">
          <div className="container-pro grid grid-cols-2 lg:grid-cols-4 gap-5">
            <Counter label="Projects Completed" value={c.projects_completed} />
            <Counter label="Services Offered" value={c.services_offered} />
            <Counter label="Industries Served" value={c.industries_served} />
            <Counter label="Client Satisfaction" value={c.client_satisfaction} suffix="%" />
          </div>
        </section>
      </section>

      {/* ABOUT PREVIEW */}
      <section className="border-t border-white/[0.06] py-20" style={SECTION_SURFACE}>
        <div className="container-pro grid gap-12 lg:grid-cols-2 items-center">
          <Reveal className="space-y-6">
            <div>
              <span className="section-eyebrow">Who We Are</span>
              <h2 className="text-3xl md:text-4xl font-semibold text-coolwhite">
                A creative team at the intersection of design, technology and AI.
              </h2>
            </div>

            <div className="overflow-hidden rounded-2xl border border-white/10">
              <img
                src="/about.png"
                alt="Creative team at the intersection of design, technology and AI"
                className="w-full h-64 md:h-80 object-cover"
                loading="lazy"
              />
            </div>
          </Reveal>

          <Reveal delay={0.1} className="space-y-5">
            {[
              { t: 'Our Vision', d: settings.about.vision },
              { t: 'Our Mission', d: settings.about.mission },
              { t: 'Our Philosophy', d: settings.about.philosophy },
              { t: 'Why Maharavi', d: settings.about.why_maharavi },
            ].filter((x) => x.d).map(({ t, d }) => (
              <div key={t} className="flex gap-4">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-cyan-accent" aria-hidden="true" />
                <p className="text-sm text-muted-text leading-relaxed">
                  <span className="font-semibold text-coolwhite">{t}. </span>{d}
                </p>
              </div>
            ))}
            <Link to="/about" className="btn-secondary mt-2">
              Know More <ArrowRight size={16} />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* SERVICES */}
      <section className="border-t border-white/[0.06] py-16" style={SECTION_SURFACE}>
        <div className="container-pro">
          <SectionHeading
            eyebrow="What We Do"
            title="Services that cover your entire digital journey"
            subtitle="From foundational digital solutions to intelligent AI systems."
          />
          {[
            { label: 'Digital Solutions', items: digital },
            { label: 'AI Solutions', items: ai },
          ].map((group) => (
            <div key={group.label} className="mt-14">
              <Reveal>
                <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-lavender-soft">{group.label}</h3>
              </Reveal>
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((s, i) => (
                  <Reveal key={s.id} delay={i * 0.05}>
                    <Link
                      to={`/services/${s.slug}`}
                      className="card-surface group block h-full p-7 hover:-translate-y-1.5"
                    >
                      <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-royal to-surface text-cyan-accent transition-all duration-300 group-hover:from-cyan-accent group-hover:to-violet group-hover:text-midnight-deep group-hover:scale-110">
                        <Sparkles size={20} />
                      </span>
                      <h4 className="mt-5 text-lg font-semibold text-coolwhite font-display">{s.title}</h4>
                      <p className="mt-2 text-sm text-muted-text leading-relaxed">{s.short_description}</p>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-cyan-accent opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                        Learn More <ArrowRight size={14} />
                      </span>
                    </Link>
                  </Reveal>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURED PROJECTS */}
      {featured.length > 0 && (
        <section className="border-t border-white/[0.06] py-16" style={SECTION_SURFACE}>
          <div className="container-pro">
            <SectionHeading eyebrow="Our Work" title="Featured Projects" />
            <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featured.map((p, i) => (
                <Reveal key={p.id} delay={i * 0.06}>
                  <Link to={`/portfolio/${p.slug}`} className="card-surface group block overflow-hidden">
                    <div className="relative aspect-[4/3] overflow-hidden bg-surface">
                      {p.cover_image ? (
                        <img
                          src={p.cover_image}
                          alt={p.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-muted-text">
                          <Sparkles size={36} />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-midnight-deep via-transparent opacity-80" />
                    </div>
                    <div className="p-6">
                      {p.project_categories && (
                        <span className="text-xs uppercase tracking-wider text-cyan-accent">{p.project_categories.name}</span>
                      )}
                      <h4 className="mt-1.5 font-display text-lg font-semibold text-coolwhite">{p.title}</h4>
                      <p className="mt-2 text-sm text-muted-text line-clamp-2">{p.summary}</p>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-cyan-accent">
                        View Case Study <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                      </span>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
            <div className="mt-10 text-center">
              <Link to="/portfolio" className="btn-secondary">
                View Full Portfolio <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* TESTIMONIALS */}
      {testimonials.length > 0 && (
        <section className="border-t border-white/[0.06] py-16" style={SECTION_SURFACE}>
          <div className="container-pro">
            <SectionHeading
              eyebrow="Testimonials"
              title="What our clients say"
              subtitle="Real feedback from businesses we have partnered with."
            />
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {testimonials.map((t, i) => (
                <Reveal key={t.id} delay={i * 0.06}>
                  <figure className="card-surface flex h-full flex-col rounded-2xl border border-white/10 p-7 transition-all duration-300 hover:-translate-y-1 hover:border-cyan-accent/40">
                    <figcaption className="flex items-center gap-3.5">
                      {t.avatar_image ? (
                        <img
                          src={t.avatar_image}
                          alt={t.name}
                          loading="lazy"
                          className="h-12 w-12 rounded-full object-cover ring-2 ring-cyan-accent/30"
                        />
                      ) : (
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-royal to-surface font-display text-base font-semibold text-cyan-accent ring-2 ring-cyan-accent/20">
                          {t.name.charAt(0).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0">
                        <span className="block truncate text-base font-semibold text-coolwhite">
                          {t.name}
                        </span>
                        {(t.role || t.company) && (
                          <span className="block truncate text-xs text-muted-text">
                            {[t.role, t.company].filter(Boolean).join(', ')}
                          </span>
                        )}
                      </div>
                    </figcaption>

                    <div
                      className="mt-5 flex items-center gap-1"
                      aria-label={`Rated ${t.rating} out of 5`}
                    >
                      {Array.from({ length: 5 }).map((_, si) => (
                        <Star
                          key={si}
                          size={16}
                          className={
                            si < t.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'fill-white/10 text-white/10'
                          }
                        />
                      ))}
                    </div>

                    <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-muted-text">
                      “{t.quote}”
                    </blockquote>
                  </figure>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* BLOG */}
      {posts.length > 0 && (
        <section className="border-t border-white/[0.06] py-16" style={SECTION_SURFACE}>
          <div className="container-pro">
            <SectionHeading
              eyebrow="Insights"
              title="From our blog"
              subtitle="Ideas, guides and updates from the Maharavi team."
            />
            <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((p, i) => (
                <Reveal key={p.id} delay={i * 0.06}>
                  <Link
                    to={`/blog/${p.slug}`}
                    className="card-surface group flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 transition-all duration-300 hover:-translate-y-1 hover:border-cyan-accent/40"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-surface">
                      {p.cover_image ? (
                        <img
                          src={p.cover_image}
                          alt={p.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-muted-text">
                          <Newspaper size={32} />
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-6">
                      {p.blog_categories && (
                        <span className="text-xs uppercase tracking-wider text-cyan-accent">
                          {p.blog_categories.name}
                        </span>
                      )}
                      <h3 className="mt-1.5 font-display text-lg font-semibold text-coolwhite line-clamp-2">
                        {p.title}
                      </h3>
                      {p.excerpt && (
                        <p className="mt-2 flex-1 text-sm text-muted-text leading-relaxed line-clamp-3">
                          {p.excerpt}
                        </p>
                      )}
                      <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-cyan-accent">
                        Read Article{' '}
                        <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                      </span>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
            <div className="mt-10 text-center">
              <Link to="/blog" className="btn-secondary">
                View All Posts <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* FAQS */}
      {faqs.length > 0 && (
        <section className="border-t border-white/[0.06] py-16" style={SECTION_SURFACE}>
          <div className="container-pro max-w-3xl">
            <SectionHeading eyebrow="Questions" title="Frequently Asked Questions" />
            <div className="mt-12 space-y-3">
              {faqs.map((f, i) => (
                <Reveal key={f.id} delay={i * 0.04}>
                  <div className="card-surface overflow-hidden">
                    <button
                      onClick={() => setOpenFaq(openFaq === f.id ? null : f.id)}
                      className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                      aria-expanded={openFaq === f.id}
                    >
                      <span className="font-medium text-coolwhite">{f.question}</span>
                      <ChevronDown
                        size={18}
                        className={`shrink-0 text-cyan-accent transition-transform duration-300 ${openFaq === f.id ? 'rotate-180' : ''}`}
                      />
                    </button>
                    <motion.div
                      initial={false}
                      animate={{ height: openFaq === f.id ? 'auto' : 0, opacity: openFaq === f.id ? 1 : 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <p className="px-6 pb-5 text-sm text-muted-text leading-relaxed">{f.answer}</p>
                    </motion.div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FINAL CTA */}
      <section className="border-t border-white/[0.06] pt-10 pb-16 md:pt-12 md:pb-24" style={SECTION_SURFACE}>
        <div className="container-pro">
          <Reveal>
            <div
              className="relative overflow-hidden rounded-3xl border border-white/10 p-8 sm:p-10 md:p-14 bg-cover bg-center bg-no-repeat"
              style={{
                backgroundImage: `
                  linear-gradient(rgba(5, 8, 35, 0.45), rgba(5, 8, 35, 0.65)),
                  url('https://ufsyeptkkrmeevlhcqmp.supabase.co/storage/v1/object/public/media/uploads/1798020459342-about.png')
                `,
              }}
            >
              <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/45 to-black/65 pointer-events-none" />

              <h2 className="relative z-10 font-display text-2xl sm:text-3xl md:text-5xl font-semibold text-white">
                Have an Idea? Let&apos;s Build Something Extraordinary.
              </h2>
              <p className="relative z-10 mt-4 text-sm sm:text-base text-gray-200 max-w-xl mx-auto">
                Tell us about your project and get a detailed plan and quote.
              </p>
              <div className="relative z-10 mt-8">
                <Link
                  to="/contact"
                  onClick={() => trackEvent('cta_click', { location: 'home_final_cta', label: 'start_project' })}
                  className="btn-primary mt-8 inline-flex items-center gap-2 !text-white"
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