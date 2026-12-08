import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig, motion, useMotionValue, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { ArrowUp, ArrowUpRight, ImageOff, Mail, X } from 'lucide-react';
import { aboutArt, aboutCopy, homeProjects, reelImages, services, type HomeArtwork, type HomeProject } from './homeContent';
import { LivingPortrait } from './portrait/LivingPortrait';
import '@fontsource/kanit/latin-300.css';
import '@fontsource/kanit/latin-400.css';
import '@fontsource/kanit/latin-500.css';
import '@fontsource/kanit/latin-600.css';
import '@fontsource/kanit/latin-700.css';
import '@fontsource/kanit/latin-800.css';
import '@fontsource/kanit/latin-900.css';
import './styles.css';

const contactEmail = 'devyansharma13@gmail.com';
const linkedIn = 'https://www.linkedin.com/in/devyansh-sharma-5a8ba2292/';
const behance = 'https://www.behance.net/devyanshsharma';
const resume = '/media/devyansh-sharma-resume.pdf';
const ease = [0.25, 0.1, 0.25, 1] as const;
const fadeElements = { div: motion.create('div'), nav: motion.create('nav') };
const sectionTitle = 'text-center text-[clamp(3rem,12vw,160px)] font-black uppercase leading-none tracking-tight';

type FadeProps = {
  as?: keyof typeof fadeElements;
  children: ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  x?: number;
  y?: number;
};

function FadeIn({ as = 'div', children, className, delay = 0, duration = 0.7, x = 0, y = 30 }: FadeProps) {
  const Element = fadeElements[as];
  const reduced = useReducedMotion();

  return (
    <Element
      aria-label={as === 'nav' ? 'Main navigation' : undefined}
      className={className}
      initial={reduced ? false : { opacity: 0, x, y }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, margin: '50px', amount: 0 }}
      transition={{ delay: reduced ? 0 : delay, duration: reduced ? 0 : duration, ease }}
    >
      {children}
    </Element>
  );
}

function GradientLink({ href, children, newTab = false }: { href: string; children: ReactNode; newTab?: boolean }) {
  return (
    <a
      className="contact-btn inline-flex items-center justify-center whitespace-nowrap rounded-full px-8 py-3 text-xs font-medium uppercase tracking-widest text-white sm:px-10 sm:py-3.5 sm:text-sm md:px-12 md:py-4 md:text-base"
      href={href}
      target={newTab ? '_blank' : undefined}
      rel={newTab ? 'noreferrer' : undefined}
    >
      {children}
    </a>
  );
}

function Hero() {
  return (
    <section className="hero relative isolate flex w-full flex-col overflow-x-clip" aria-labelledby="hero-title" id="top">
      <FadeIn
        as="nav"
        className="relative z-30 flex items-center justify-between px-6 pt-6 text-sm font-medium uppercase tracking-wider md:px-10 md:pt-8 md:text-lg lg:text-[1.4rem]"
        y={-20}
      >
        <a href="#about">About</a>
        <a href="#services">Services</a>
        <a href="#projects">Projects</a>
        <a href="#contact">Contact</a>
      </FadeIn>
      <div className="mt-6 overflow-hidden sm:mt-4 md:-mt-5">
        <FadeIn y={40} delay={0.15}>
          <h1
            id="hero-title"
            className="hero-heading w-full whitespace-nowrap text-center text-[10.25vw] font-black uppercase leading-none tracking-tight sm:text-[10.5vw]"
          >
            Hi, I am Devyansh
          </h1>
        </FadeIn>
      </div>
      <LivingPortrait>
        {(portrait) => <FadeIn className="hero-portrait-inner" y={30} delay={0.6}>{portrait}</FadeIn>}
      </LivingPortrait>
      <div className="pointer-events-none relative z-20 mt-auto flex items-end justify-between gap-3 px-6 pb-7 sm:pb-8 md:px-10 md:pb-10">
        <FadeIn delay={0.35} y={20}>
          <p className="max-w-[160px] text-[clamp(0.75rem,1.4vw,1.5rem)] font-light uppercase leading-snug tracking-wide sm:max-w-[220px] md:max-w-[260px]">
            Product &amp; UI/UX designer working across physical and digital experiences
          </p>
          <p className="mt-2 whitespace-nowrap text-xs leading-snug text-[#b9c4cd] sm:text-sm">
            Go on, tug my face.
          </p>
        </FadeIn>
        <FadeIn className="pointer-events-auto" delay={0.5} y={20}>
          <GradientLink href="#contact">Contact Me</GradientLink>
        </FadeIn>
      </div>
    </section>
  );
}

const reelRows = [reelImages.slice(0, 11), reelImages.slice(11)];
const tileSpan = 420 + 12;

function loopOffset(shift: number, images: number) {
  const span = images * tileSpan;
  return ((shift % span) + span) % span - span;
}

function ProjectMarquee() {
  const section = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const offset = useMotionValue(0);
  const firstRow = useTransform(offset, (value) => loopOffset(value - 200, reelRows[0].length));
  const secondRow = useTransform(offset, (value) => loopOffset(200 - value, reelRows[1].length));

  useEffect(() => {
    if (reduced) return;

    function update() {
      if (section.current) {
        const sectionTop = section.current.getBoundingClientRect().top + window.scrollY;
        offset.set((window.scrollY - sectionTop + window.innerHeight) * 0.3);
      }
    }

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [offset, reduced]);

  return (
    <section className="flex flex-col gap-3 overflow-hidden pt-24 pb-10 sm:pt-32 md:pt-40" ref={section} aria-hidden="true">
      {reelRows.map((row, rowIndex) => (
        <motion.div
          className="flex w-max gap-3 will-change-transform"
          key={rowIndex}
          style={{ x: reduced ? 0 : rowIndex === 0 ? firstRow : secondRow }}
        >
          {[...row, ...row, ...row].map((source, index) => (
            <img
              className="reel-tile shrink-0 rounded-2xl object-cover"
              key={index}
              src={source}
              alt=""
              width={420}
              height={270}
              loading="lazy"
              decoding="async"
            />
          ))}
        </motion.div>
      ))}
    </section>
  );
}

function AnimatedCharacter({ character, index, total, progress }: {
  character: string;
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const opacity = useTransform(progress, [index / total, Math.min(1, (index + 6) / total)], [0.2, 1]);
  return (
    <span className="relative inline-block">
      <span className="invisible">{character}</span>
      <motion.span className="absolute inset-0" style={{ opacity }}>{character}</motion.span>
    </span>
  );
}

function AnimatedText({ text }: { text: string }) {
  const paragraph = useRef<HTMLParagraphElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: paragraph, offset: ['start 0.8', 'end 0.2'] });
  const words = text.split(' ');
  const characters = text.length - words.length + 1;
  let position = 0;

  return (
    <p ref={paragraph} className="max-w-[560px] text-center text-[clamp(1rem,2vw,1.35rem)] font-medium leading-relaxed">
      {reduced ? text : (
        <>
          <span className="sr-only">{text}</span>
          <span aria-hidden="true">
            {words.map((word, wordIndex) => (
              <Fragment key={wordIndex}>
                {wordIndex > 0 && ' '}
                <span className="inline-block whitespace-nowrap">
                  {Array.from(word).map((character, characterIndex) => (
                    <AnimatedCharacter key={characterIndex} character={character} index={position++} total={characters} progress={scrollYProgress} />
                  ))}
                </span>
              </Fragment>
            ))}
          </span>
        </>
      )}
    </p>
  );
}

function AboutDecoration({ art }: { art: (typeof aboutArt)[number] }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <FadeIn className={'about-art about-art--' + art.key} x={art.x} y={0} duration={0.9} delay={art.delay}>
      <div aria-hidden="true">
        {!loaded && <span className="about-art-fallback" />}
        <img
          src={art.src}
          alt=""
          loading="lazy"
          decoding="async"
          className={loaded ? 'opacity-100' : 'opacity-0'}
          onLoad={() => setLoaded(true)}
        />
      </div>
    </FadeIn>
  );
}

function About() {
  return (
    <section className="relative isolate grid min-h-screen place-items-center px-5 py-20 sm:px-8 md:px-10" id="about" aria-labelledby="about-title">
      {aboutArt.map((art) => <AboutDecoration key={art.key} art={art} />)}
      <div className="about-copy relative z-10 flex flex-col items-center gap-16 sm:gap-20 md:gap-24">
        <div className="flex flex-col items-center gap-10 sm:gap-14 md:gap-16">
          <FadeIn y={40}>
            <h2 className={'hero-heading ' + sectionTitle} id="about-title">About me</h2>
          </FadeIn>
          <AnimatedText text={aboutCopy} />
        </div>
        <FadeIn className="flex flex-wrap items-center justify-center gap-3 max-[380px]:[&>a]:px-5 sm:gap-5">
          <GradientLink href="#contact">Contact Me</GradientLink>
          <GradientLink href={resume} newTab>Resume</GradientLink>
        </FadeIn>
      </div>
    </section>
  );
}

function Services() {
  return (
    <section className="section-round bg-white px-5 pt-20 pb-28 text-[#0C0C0C] sm:px-8 sm:pt-24 sm:pb-36 md:px-10 md:pt-32 md:pb-44" id="services" aria-labelledby="services-title">
      <FadeIn y={40} className="mb-16 sm:mb-20 md:mb-28">
        <h2 className={sectionTitle} id="services-title">Services</h2>
      </FadeIn>
      <ol className="mx-auto max-w-5xl divide-y divide-[#0c0c0c]/15">
        {services.map(({ name, description }, index) => (
          <li key={name}>
            <FadeIn delay={index * 0.1} className="flex items-center gap-6 py-8 sm:gap-12 sm:py-10 md:gap-20 md:py-12">
              <span className="w-[1.3em] shrink-0 text-[clamp(3rem,10vw,140px)] font-black leading-[0.85] tabular-nums" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <div>
                <h3 className="text-[clamp(1rem,2.2vw,2.1rem)] font-medium uppercase">{name}</h3>
                <p className="mt-1 max-w-2xl text-[clamp(0.85rem,1.6vw,1.25rem)] font-light leading-relaxed opacity-60">{description}</p>
              </div>
            </FadeIn>
          </li>
        ))}
      </ol>
    </section>
  );
}

function ProjectImage({ image, position }: { image: HomeArtwork; position: number }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className={'project-image project-image--' + position}>
      {failed ? (
        <span className="project-missing">
          <ImageOff size={20} strokeWidth={1.5} aria-hidden="true" />
          Preview unavailable
        </span>
      ) : (
        <img src={image.src} alt={image.alt} loading="lazy" decoding="async" onError={() => setFailed(true)} />
      )}
    </div>
  );
}

function ProjectImages({ project }: { project: HomeProject }) {
  return (
    <div className="project-images grid gap-2 sm:gap-3" data-project={project.id}>
      {project.images.map((image, position) => <ProjectImage key={image.src} image={image} position={position} />)}
    </div>
  );
}

function ProjectCard({ project, index, progress, onOpen }: {
  project: HomeProject;
  index: number;
  progress: MotionValue<number>;
  onOpen: () => void;
}) {
  const reduced = useReducedMotion();
  const targetScale = 1 - (homeProjects.length - 1 - index) * 0.03;
  const start = index / homeProjects.length;
  const scale = useTransform(progress, [start, 1], [1, targetScale]);

  return (
    <div className="project-slot" style={{ top: 'calc(var(--stack-top) + ' + index * 28 + 'px)', zIndex: index + 1 }}>
      <motion.article
        className="project-card bg-[#0C0C0C] border-2 border-[#D7E2EA] p-4 sm:p-6 md:p-8"
        style={{ scale: reduced ? 1 : scale, transformOrigin: 'top center' }}
        aria-labelledby={'title-' + project.id}
      >
        <div className="project-heading">
          <span className="project-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          <div className="project-name">
            <p className="project-category">{project.category}</p>
            <h3 id={'title-' + project.id}>{project.name}</h3>
          </div>
          <button type="button" className="live-btn" onClick={onOpen} aria-label={'Read case study for ' + project.name} aria-haspopup="dialog">
            Case Study
          </button>
        </div>
        <ProjectImages project={project} />
      </motion.article>
    </div>
  );
}

function Projects({ onOpen }: { onOpen: (project: HomeProject) => void }) {
  const stack = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: stack, offset: ['start start', 'end end'] });

  return (
    <section className="section-round relative z-10 -mt-10 bg-[#0C0C0C] px-5 py-20 sm:-mt-12 sm:px-8 sm:py-24 md:-mt-14 md:px-10 md:py-32" id="projects" aria-labelledby="projects-title">
      <FadeIn className="mb-14 sm:mb-20 md:mb-24" y={40}>
        <h2 className={'hero-heading ' + sectionTitle} id="projects-title">Project</h2>
      </FadeIn>
      <div className="mx-auto max-w-[1380px]" ref={stack}>
        {homeProjects.map((project, index) => (
          <ProjectCard key={project.id} project={project} index={index} progress={scrollYProgress} onOpen={() => onOpen(project)} />
        ))}
      </div>
      <div className="mt-8 flex justify-center">
        <a className="live-btn gap-2" href={behance} target="_blank" rel="noreferrer">
          More projects on Behance <ArrowUpRight size={17} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}

function ProjectDialog({ project, onClose }: { project: HomeProject | null; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (project && element && !element.open) {
      element.showModal();
      element.scrollTop = 0;
    }
  }, [project]);

  return (
    <dialog
      className="project-dialog"
      ref={dialog}
      aria-labelledby="project-dialog-title"
      aria-describedby="project-dialog-summary"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      {project && (
        <div className="project-dialog-content">
          <div className="mb-6 flex items-start justify-between gap-5">
            <div>
              <p className="project-category">{project.category}</p>
              <h2 id="project-dialog-title" className="text-3xl font-medium uppercase leading-tight sm:text-5xl">{project.name}</h2>
            </div>
            <button className="dialog-close" type="button" aria-label="Close case study" autoFocus onClick={() => dialog.current?.close()}>
              <X size={22} aria-hidden="true" />
            </button>
          </div>
          <p className="mb-5 max-w-2xl text-sm font-light leading-relaxed sm:text-base" id="project-dialog-summary">{project.summary}</p>
          <div className="mb-6 grid gap-5 border-y border-[#d7e2ea]/20 py-5 sm:grid-cols-3">
            {project.caseStudy.map(({ title, body }) => (
              <section key={title}>
                <h3 className="mb-1 text-sm font-medium uppercase tracking-wider">{title}</h3>
                <p className="text-sm font-light leading-relaxed text-[#b9c4cd]">{body}</p>
              </section>
            ))}
          </div>
          {project.prototypeScreens ? (
            <>
              <img
                className="block h-auto w-full rounded-3xl"
                src={project.images[2].src}
                alt={project.images[2].alt}
                width={project.images[2].width}
                height={project.images[2].height}
                loading="lazy"
                decoding="async"
              />
              <section className="mt-7" aria-labelledby="prototype-screens-title">
                <h3 id="prototype-screens-title" className="text-sm font-medium uppercase tracking-wider">Prototype screens</h3>
                <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5">
                  {project.prototypeScreens.map((screen) => (
                    <figure key={screen.src}>
                      <a
                        className="block rounded-2xl"
                        href={screen.src}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={'View ' + screen.label + ' at full size'}
                      >
                        <img
                          className="block h-auto w-full rounded-2xl"
                          src={screen.src}
                          alt={screen.alt}
                          width={screen.width}
                          height={screen.height}
                          loading="lazy"
                          decoding="async"
                        />
                      </a>
                      <figcaption className="mt-2 text-sm text-[#b9c4cd]">{screen.label}</figcaption>
                    </figure>
                  ))}
                </div>
              </section>
            </>
          ) : <ProjectImages key={project.id} project={project} />}
        </div>
      )}
    </dialog>
  );
}

function Contact() {
  return (
    <footer className="site-footer px-6 pt-16 pb-8 md:px-10 md:pt-24" id="contact" aria-labelledby="contact-title">
      <div className="mx-auto max-w-5xl">
        <h2 className="hero-heading text-[clamp(3rem,10vw,112px)] font-black uppercase leading-none tracking-tight" id="contact-title">Contact</h2>
        <div className="footer-links">
          <a href={'mailto:' + contactEmail}><Mail size={18} aria-hidden="true" />{contactEmail}</a>
          <a href={linkedIn} target="_blank" rel="noreferrer">LinkedIn<ArrowUpRight size={17} aria-hidden="true" /></a>
        </div>
        <div className="footer-bottom">
          <span>Devyansh Sharma</span>
          <a href="#top">Back to top<ArrowUp size={16} aria-hidden="true" /></a>
        </div>
      </div>
    </footer>
  );
}

function App() {
  const [selectedProject, setSelectedProject] = useState<HomeProject | null>(null);

  return (
    <MotionConfig reducedMotion="user">
      <div className="site">
        <a className="skip-link" href="#main">Skip to content</a>
        <main id="main">
          <Hero />
          <ProjectMarquee />
          <About />
          <Services />
          <Projects onOpen={setSelectedProject} />
        </main>
        <Contact />
      </div>
      <ProjectDialog project={selectedProject} onClose={() => setSelectedProject(null)} />
    </MotionConfig>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
