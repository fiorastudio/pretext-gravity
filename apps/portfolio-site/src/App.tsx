import React, { useEffect, useRef, useState } from 'react';
import { layoutNextLine, prepareWithSegments } from '@chenglou/pretext';
import './App.css';

type Pointer = {
  x: number;
  y: number;
  active: boolean;
};

type Point = {
  x: number;
  y: number;
};

type SystemPreset = {
  id: string;
  label: string;
  year: string;
  petals: number;
  scale: number;
  speed: number;
  palette: [string, string, string];
  summary: string;
};

const HERO_COPY = `ClawDogLab builds interfaces where motion is not decoration but layout logic. Text behaves like matter. Geometry behaves like editorial direction. Pretext lets language reflow around living parametric systems so a portfolio can feel less like a menu of static thumbnails and more like a responsive field of thought. This prototype imagines a personal site where every project is a force condition and every sentence is shaped by code, motion, and design. `;

const SYSTEMS: SystemPreset[] = [
  {
    id: 'superformula',
    label: 'Superformula Bloom',
    year: 'System 01',
    petals: 7,
    scale: 1,
    speed: 1,
    palette: ['rgba(214, 104, 54, 0.92)', 'rgba(132, 44, 84, 0.72)', 'rgba(40, 39, 75, 0.16)'],
    summary: 'Editorial motion study for hero narratives and living biographies.',
  },
  {
    id: 'orbit',
    label: 'Spiral Orbit',
    year: 'System 02',
    petals: 4,
    scale: 0.92,
    speed: 1.35,
    palette: ['rgba(68, 142, 188, 0.9)', 'rgba(48, 86, 128, 0.68)', 'rgba(17, 30, 52, 0.16)'],
    summary: 'A faster, tighter profile suited to product launches and transition moments.',
  },
  {
    id: 'rose',
    label: 'Rose Frequency',
    year: 'System 03',
    petals: 9,
    scale: 1.08,
    speed: 0.76,
    palette: ['rgba(201, 75, 110, 0.92)', 'rgba(110, 31, 73, 0.72)', 'rgba(44, 22, 45, 0.16)'],
    summary: 'Softer but denser displacement for reflective writing and case studies.',
  },
];

const PROJECTS = [
  {
    title: 'Parametric Automation',
    meta: 'Generative pipeline',
    body: 'A daily system for producing animated parametric studies, from Lissajous grids to superformula blooms, as a repeatable visual practice.',
  },
  {
    title: 'Interactive Reading Fields',
    meta: 'Pretext experiment',
    body: 'Layout as negotiation: text dynamically yields to a moving form instead of locking to a static column.',
  },
  {
    title: 'AI Workflow Instruments',
    meta: 'Applied interface design',
    body: 'Tooling for creators where automation, language, and visual systems stay legible enough to actually ship.',
  },
];

const WRITING = [
  'I am most interested in interfaces that explain themselves through behavior instead of instruction.',
  'A portfolio should not merely document projects. It should demonstrate the design logic behind them.',
  'My work sits between motion design, computational graphics, product thinking, and tool-making.',
];

const FONT_FAMILY = '"Iowan Old Style", "Palatino Linotype", "Book Antiqua", Georgia, serif';
const FONT_SIZE = 21;
const LINE_HEIGHT = 29;
const TEXT_MARGIN = 40;
const SAMPLE_COUNT = 360;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const superformulaPoint = (
  theta: number,
  m: number,
  n1: number,
  n2: number,
  n3: number,
) => {
  const t1 = Math.pow(Math.abs(Math.cos((m * theta) / 4)), n2);
  const t2 = Math.pow(Math.abs(Math.sin((m * theta) / 4)), n3);
  const sum = t1 + t2;

  if (sum === 0) {
    return 0;
  }

  return Math.pow(sum, -1 / n1);
};

const buildPolygon = (
  width: number,
  height: number,
  center: Point,
  system: SystemPreset,
  time: number,
) => {
  const radius = clamp(Math.min(width, height) * 0.19, 96, 186);
  const n1 = 0.58 + Math.sin(time * system.speed * 0.42) * 0.1;
  const n2 = 1 + Math.sin(time * system.speed * 0.95) * 0.24;
  const n3 = 1.18 + Math.cos(time * system.speed * 1.1) * 0.28;
  const rotation = time * system.speed * 0.28;
  const points: Point[] = [];

  for (let index = 0; index < SAMPLE_COUNT; index += 1) {
    const theta = (index / SAMPLE_COUNT) * Math.PI * 2;
    const radial = superformulaPoint(theta, system.petals, n1, n2, n3);
    const pulse = 0.9 + Math.sin(time * system.speed * 1.2 + theta * 2.4) * 0.06;
    const finalRadius = radius * system.scale * radial * pulse;
    const angle = theta + rotation;
    points.push({
      x: center.x + Math.cos(angle) * finalRadius,
      y: center.y + Math.sin(angle) * finalRadius,
    });
  }

  return points;
};

const getHorizontalGap = (
  polygon: Point[],
  y: number,
  minX: number,
  maxX: number,
  padding: number,
) => {
  const intersections: number[] = [];

  for (let index = 0; index < polygon.length; index += 1) {
    const a = polygon[index];
    const b = polygon[(index + 1) % polygon.length];
    const minY = Math.min(a.y, b.y);
    const maxY = Math.max(a.y, b.y);

    if (y < minY || y >= maxY || a.y === b.y) {
      continue;
    }

    const t = (y - a.y) / (b.y - a.y);
    intersections.push(a.x + t * (b.x - a.x));
  }

  if (intersections.length < 2) {
    return null;
  }

  intersections.sort((left, right) => left - right);

  const start = clamp(intersections[0] - padding, minX, maxX);
  const end = clamp(intersections[intersections.length - 1] + padding, minX, maxX);

  if (end - start < 56) {
    return null;
  }

  return { start, end };
};

const App: React.FC = () => {
  const heroRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const pointerRef = useRef<Pointer>({ x: 0, y: 0, active: false });
  const [heroSize, setHeroSize] = useState({ width: 0, height: 0 });
  const [activeSystem, setActiveSystem] = useState<SystemPreset>(SYSTEMS[0]);

  useEffect(() => {
    const element = heroRef.current;

    if (!element) {
      return undefined;
    }

    const updateHeroSize = () => {
      const rect = element.getBoundingClientRect();
      setHeroSize({
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      });
    };

    updateHeroSize();

    const observer = new ResizeObserver(updateHeroSize);
    observer.observe(element);
    window.addEventListener('resize', updateHeroSize);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateHeroSize);
    };
  }, []);

  useEffect(() => {
    const element = heroRef.current;

    if (!element) {
      return undefined;
    }

    const handlePointerMove = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect();
      pointerRef.current = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        active: true,
      };
    };

    const handlePointerLeave = () => {
      pointerRef.current = { ...pointerRef.current, active: false };
    };

    element.addEventListener('pointermove', handlePointerMove);
    element.addEventListener('pointerleave', handlePointerLeave);

    return () => {
      element.removeEventListener('pointermove', handlePointerMove);
      element.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas || heroSize.width === 0 || heroSize.height === 0) {
      return undefined;
    }

    const context = canvas.getContext('2d');

    if (!context) {
      return undefined;
    }

    const dpr = window.devicePixelRatio || 1;
    canvas.width = heroSize.width * dpr;
    canvas.height = heroSize.height * dpr;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);

    const font = `${FONT_SIZE}px ${FONT_FAMILY}`;
    const prepared = prepareWithSegments(HERO_COPY.repeat(7), font);
    const center = {
      x: heroSize.width * 0.72,
      y: heroSize.height * 0.5,
    };
    const target = { ...center };

    const draw = (timestamp: number) => {
      const time = timestamp / 1000;
      context.clearRect(0, 0, heroSize.width, heroSize.height);

      const wash = context.createLinearGradient(0, 0, heroSize.width, heroSize.height);
      wash.addColorStop(0, '#efe4d2');
      wash.addColorStop(0.5, '#d3d4cd');
      wash.addColorStop(1, '#b7c1c9');
      context.fillStyle = wash;
      context.fillRect(0, 0, heroSize.width, heroSize.height);

      context.fillStyle = 'rgba(255, 255, 255, 0.34)';
      context.fillRect(heroSize.width * 0.04, heroSize.height * 0.08, heroSize.width * 0.48, heroSize.height * 0.8);

      const pointer = pointerRef.current;
      const driftX = Math.cos(time * 0.45) * 32;
      const driftY = Math.sin(time * 0.62) * 28;
      target.x = pointer.active ? pointer.x : heroSize.width * 0.72 + driftX;
      target.y = pointer.active ? pointer.y : heroSize.height * 0.5 + driftY;

      center.x += (target.x - center.x) * 0.08;
      center.y += (target.y - center.y) * 0.08;

      const polygon = buildPolygon(heroSize.width, heroSize.height, center, activeSystem, time);

      context.beginPath();
      polygon.forEach((point, index) => {
        if (index === 0) {
          context.moveTo(point.x, point.y);
        } else {
          context.lineTo(point.x, point.y);
        }
      });
      context.closePath();

      const radius = clamp(Math.min(heroSize.width, heroSize.height) * 0.19, 96, 186);
      const shapeGradient = context.createRadialGradient(
        center.x - radius * 0.25,
        center.y - radius * 0.2,
        radius * 0.15,
        center.x,
        center.y,
        radius * 1.15,
      );
      shapeGradient.addColorStop(0, activeSystem.palette[0]);
      shapeGradient.addColorStop(0.56, activeSystem.palette[1]);
      shapeGradient.addColorStop(1, activeSystem.palette[2]);
      context.fillStyle = shapeGradient;
      context.fill();
      context.lineWidth = 1.75;
      context.strokeStyle = 'rgba(33, 26, 23, 0.44)';
      context.stroke();

      context.font = font;
      context.textBaseline = 'top';
      context.fillStyle = '#171412';

      let cursor: { segmentIndex: number; graphemeIndex: number } = {
        segmentIndex: 0,
        graphemeIndex: 0,
      };
      let y = TEXT_MARGIN;
      const columnX = TEXT_MARGIN;
      const columnWidth = clamp(heroSize.width * 0.52, 320, 640);
      const maxX = columnX + columnWidth;

      while (y < heroSize.height - TEXT_MARGIN) {
        const gap = getHorizontalGap(polygon, y + LINE_HEIGHT / 2, columnX, maxX, 16);
        let x = columnX;
        let lineCursor = cursor;

        if (gap && gap.start > columnX + 72) {
          const leftLine = layoutNextLine(prepared, lineCursor, gap.start - columnX);
          if (leftLine) {
            context.fillText(leftLine.text, x, y);
            lineCursor = leftLine.end;
          }
        }

        if (gap) {
          x = gap.end;
          const remainingWidth = maxX - gap.end;

          if (remainingWidth > 92) {
            const rightLine = layoutNextLine(prepared, lineCursor, remainingWidth);
            if (!rightLine) {
              break;
            }

            context.fillText(rightLine.text, x, y);
            cursor = rightLine.end;
            y += LINE_HEIGHT;
            continue;
          }
        }

        const line = layoutNextLine(prepared, lineCursor, maxX - x);
        if (!line) {
          break;
        }

        context.fillText(line.text, x, y);
        cursor = line.end;
        y += LINE_HEIGHT;
      }

      animationRef.current = window.requestAnimationFrame(draw);
    };

    animationRef.current = window.requestAnimationFrame(draw);

    return () => {
      if (animationRef.current !== null) {
        window.cancelAnimationFrame(animationRef.current);
      }
    };
  }, [activeSystem, heroSize.height, heroSize.width]);

  return (
    <main className="portfolio-shell">
      <section className="hero" ref={heroRef}>
        <canvas ref={canvasRef} className="hero-canvas" />
        <div className="hero-content">
          <div className="hero-topline">
            <span>ClawDogLab</span>
            <span>Portfolio Prototype</span>
          </div>
          <div className="hero-grid">
            <div className="hero-copy">
              <p className="hero-kicker">Systems that shape language</p>
              <h1>A portfolio where parametric motion becomes layout.</h1>
              <p className="hero-body">
                Instead of presenting projects as static cards, this concept treats each
                case study as an active geometry that can push, reveal, and reorganize
                text in real time.
              </p>
            </div>
            <aside className="hero-panel">
              <p className="panel-label">{activeSystem.year}</p>
              <h2>{activeSystem.label}</h2>
              <p>{activeSystem.summary}</p>
              <div className="system-list">
                {SYSTEMS.map((system) => (
                  <button
                    key={system.id}
                    type="button"
                    className={system.id === activeSystem.id ? 'is-active' : ''}
                    onClick={() => setActiveSystem(system)}
                  >
                    <span>{system.label}</span>
                    <small>{system.summary}</small>
                  </button>
                ))}
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section className="section manifesto">
        <div className="section-intro">
          <p className="section-label">Manifesto</p>
          <h2>Design, code, and motion are one system here.</h2>
        </div>
        <div className="manifesto-grid">
          {WRITING.map((entry) => (
            <p key={entry}>{entry}</p>
          ))}
        </div>
      </section>

      <section className="section projects">
        <div className="section-intro">
          <p className="section-label">Selected Work</p>
          <h2>Projects as spatial events, not thumbnails.</h2>
        </div>
        <div className="project-grid">
          {PROJECTS.map((project) => (
            <article key={project.title} className="project-card">
              <p className="project-meta">{project.meta}</p>
              <h3>{project.title}</h3>
              <p>{project.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section process">
        <div className="section-intro">
          <p className="section-label">Process</p>
          <h2>A possible new UI paradigm: reading that negotiates with form.</h2>
        </div>
        <div className="process-grid">
          <article>
            <h3>Field conditions</h3>
            <p>
              Instead of fixed templates, pages can respond to live forces: motion,
              geometry, attention, and narrative priority.
            </p>
          </article>
          <article>
            <h3>Editorial choreography</h3>
            <p>
              Pretext makes it possible to keep text precise while allowing it to behave
              more like a design material than a rigid block.
            </p>
          </article>
          <article>
            <h3>Portfolio as proof</h3>
            <p>
              The site itself demonstrates the method. Visitors do not just read about the
              work. They experience its logic.
            </p>
          </article>
        </div>
      </section>

      <section className="section contact">
        <p className="section-label">Contact</p>
        <h2>Let’s build interfaces that move like thought.</h2>
        <p>
          For creative tooling, generative visuals, interaction experiments, and systems
          that turn language into living structure.
        </p>
      </section>
    </main>
  );
};

export default App;
