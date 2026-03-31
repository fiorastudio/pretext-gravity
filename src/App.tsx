import React, { useEffect, useRef, useState } from 'react';
import { prepareWithSegments, layoutNextLine } from '@chenglou/pretext';
import './App.css';

const COPY = `Parametric systems do more than decorate a layout. They create active geometry that can negotiate space with language. In this study, the text is measured with Pretext and then routed around a living superformula adapted from the ClawDogLab parametric archive. As the contour blooms, tightens, and drifts, each line is recomputed so the paragraph responds like a field condition instead of a fixed block. The result is closer to an interactive GIF than a static poster: motion generates structure, and structure reshapes reading in real time. `;

type Pointer = {
  x: number;
  y: number;
  active: boolean;
};

type Point = {
  x: number;
  y: number;
};

type Controls = {
  petals: number;
  scale: number;
  speed: number;
};

const FONT_FAMILY = '"Georgia", "Times New Roman", serif';
const FONT_SIZE = 22;
const LINE_HEIGHT = 30;
const MARGIN = 56;
const MAX_TEXT_WIDTH = 760;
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
  const a = 1;
  const b = 1;
  const t1 = Math.pow(Math.abs(Math.cos((m * theta) / 4) / a), n2);
  const t2 = Math.pow(Math.abs(Math.sin((m * theta) / 4) / b), n3);
  const sum = t1 + t2;

  if (sum === 0) {
    return 0;
  }

  return Math.pow(sum, -1 / n1);
};

const buildSuperformulaPolygon = (
  centerX: number,
  centerY: number,
  radius: number,
  controls: Controls,
  time: number,
) => {
  const wobble = Math.sin(time * controls.speed * 0.7) * 0.18;
  const n1 = 0.55 + Math.sin(time * controls.speed * 0.45) * 0.08;
  const n2 = 0.95 + Math.sin(time * controls.speed + wobble) * 0.24;
  const n3 = 1.2 + Math.cos(time * controls.speed * 1.15) * 0.28;
  const rotation = time * controls.speed * 0.33;
  const points: Point[] = [];

  for (let i = 0; i < SAMPLE_COUNT; i += 1) {
    const theta = (i / SAMPLE_COUNT) * Math.PI * 2;
    const radial = superformulaPoint(theta, controls.petals, n1, n2, n3);
    const pulse = 0.86 + Math.sin(time * controls.speed * 1.4 + theta * 2) * 0.06;
    const finalRadius = radius * controls.scale * radial * pulse;
    const angle = theta + rotation;

    points.push({
      x: centerX + Math.cos(angle) * finalRadius,
      y: centerY + Math.sin(angle) * finalRadius,
    });
  }

  return points;
};

const getHorizontalGap = (
  polygon: Point[],
  y: number,
  margin: number,
  width: number,
  padding: number,
) => {
  const intersections: number[] = [];

  for (let i = 0; i < polygon.length; i += 1) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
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

  const start = clamp(intersections[0] - padding, margin, width - margin);
  const end = clamp(
    intersections[intersections.length - 1] + padding,
    margin,
    width - margin,
  );

  if (end - start < 40) {
    return null;
  }

  return { start, end };
};

const App: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const pointerRef = useRef<Pointer>({ x: 0, y: 0, active: false });
  const [viewport, setViewport] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });
  const [controls, setControls] = useState<Controls>({
    petals: 7,
    scale: 1,
    speed: 1,
  });

  useEffect(() => {
    const handleResize = () => {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    const handlePointerMove = (event: PointerEvent) => {
      pointerRef.current = {
        x: event.clientX,
        y: event.clientY,
        active: true,
      };
    };

    const handlePointerLeave = () => {
      pointerRef.current = {
        ...pointerRef.current,
        active: false,
      };
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerleave', handlePointerLeave);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return undefined;
    }

    const context = canvas.getContext('2d');

    if (!context) {
      return undefined;
    }

    const font = `${FONT_SIZE}px ${FONT_FAMILY}`;
    const prepared = prepareWithSegments(COPY.repeat(9), font);
    const center = {
      x: viewport.width * 0.68,
      y: viewport.height * 0.48,
    };
    const target = { ...center };
    const dpr = window.devicePixelRatio || 1;
    canvas.width = viewport.width * dpr;
    canvas.height = viewport.height * dpr;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);

    const draw = (timestamp: number) => {
      const time = timestamp / 1000;
      context.clearRect(0, 0, viewport.width, viewport.height);

      const gradient = context.createLinearGradient(0, 0, viewport.width, viewport.height);
      gradient.addColorStop(0, '#f6efe4');
      gradient.addColorStop(0.5, '#e7d6c3');
      gradient.addColorStop(1, '#d0c2b1');
      context.fillStyle = gradient;
      context.fillRect(0, 0, viewport.width, viewport.height);

      const pointer = pointerRef.current;
      const driftX = Math.cos(time * 0.5) * 52;
      const driftY = Math.sin(time * 0.75) * 38;

      target.x = pointer.active ? pointer.x : center.x + driftX;
      target.y = pointer.active ? pointer.y : center.y + driftY;

      center.x += (target.x - center.x) * 0.07;
      center.y += (target.y - center.y) * 0.07;

      const radius = clamp(Math.min(viewport.width, viewport.height) * 0.19, 120, 240);
      const polygon = buildSuperformulaPolygon(center.x, center.y, radius, controls, time);

      context.save();
      context.beginPath();
      polygon.forEach((point, index) => {
        if (index === 0) {
          context.moveTo(point.x, point.y);
          return;
        }

        context.lineTo(point.x, point.y);
      });
      context.closePath();

      const shapeGradient = context.createRadialGradient(
        center.x - radius * 0.25,
        center.y - radius * 0.25,
        radius * 0.15,
        center.x,
        center.y,
        radius * 1.25,
      );
      shapeGradient.addColorStop(0, 'rgba(205, 92, 54, 0.9)');
      shapeGradient.addColorStop(0.55, 'rgba(134, 47, 84, 0.68)');
      shapeGradient.addColorStop(1, 'rgba(36, 39, 71, 0.15)');
      context.fillStyle = shapeGradient;
      context.fill();
      context.lineWidth = 2;
      context.strokeStyle = 'rgba(54, 31, 44, 0.7)';
      context.stroke();
      context.restore();

      context.font = font;
      context.textBaseline = 'top';
      context.fillStyle = '#1a1816';

      let cursor: { segmentIndex: number; graphemeIndex: number } = {
        segmentIndex: 0,
        graphemeIndex: 0,
      };
      let y = MARGIN;
      const rightEdge = Math.min(viewport.width - MARGIN, MARGIN + MAX_TEXT_WIDTH);

      while (y < viewport.height - MARGIN) {
        const lineY = y + LINE_HEIGHT / 2;
        const gap = getHorizontalGap(polygon, lineY, MARGIN, rightEdge, 18);
        let x = MARGIN;
        let lineCursor = cursor;

        if (gap && gap.start > MARGIN + 48) {
          const leftLine = layoutNextLine(prepared, lineCursor, gap.start - MARGIN);

          if (leftLine) {
            context.fillText(leftLine.text, x, y);
            lineCursor = leftLine.end;
          }
        }

        if (gap) {
          x = gap.end;
          const remainingWidth = rightEdge - gap.end;

          if (remainingWidth > 96) {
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

        const fullWidth = rightEdge - x;
        const line = layoutNextLine(prepared, lineCursor, fullWidth);

        if (!line) {
          break;
        }

        context.fillText(line.text, x, y);
        cursor = line.end;
        y += LINE_HEIGHT;
      }

      context.strokeStyle = 'rgba(87, 53, 49, 0.18)';
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(rightEdge + 28, 32);
      context.lineTo(rightEdge + 28, viewport.height - 32);
      context.stroke();

      animationRef.current = window.requestAnimationFrame(draw);
    };

    animationRef.current = window.requestAnimationFrame(draw);

    return () => {
      if (animationRef.current !== null) {
        window.cancelAnimationFrame(animationRef.current);
      }
    };
  }, [controls, viewport.height, viewport.width]);

  return (
    <main className="app-shell">
      <canvas ref={canvasRef} className="scene" />
      <section className="control-panel">
        <p className="eyebrow">ClawDogLab Parametric Study</p>
        <h1>Interactive superformula pushes live text with Pretext.</h1>
        <p className="lede">
          The contour is adapted from the parametric generator in your Documents folder
          and animated like a living GIF. Move your pointer through the field to bend the
          shape and watch the copy re-wrap in real time.
        </p>
        <label>
          Petal count
          <input
            type="range"
            min="3"
            max="10"
            step="1"
            value={controls.petals}
            onChange={(event) =>
              setControls((current) => ({
                ...current,
                petals: Number(event.target.value),
              }))
            }
          />
          <span>{controls.petals}</span>
        </label>
        <label>
          Shape scale
          <input
            type="range"
            min="0.75"
            max="1.25"
            step="0.01"
            value={controls.scale}
            onChange={(event) =>
              setControls((current) => ({
                ...current,
                scale: Number(event.target.value),
              }))
            }
          />
          <span>{controls.scale.toFixed(2)}x</span>
        </label>
        <label>
          Motion speed
          <input
            type="range"
            min="0.4"
            max="2.2"
            step="0.05"
            value={controls.speed}
            onChange={(event) =>
              setControls((current) => ({
                ...current,
                speed: Number(event.target.value),
              }))
            }
          />
          <span>{controls.speed.toFixed(2)}x</span>
        </label>
      </section>
    </main>
  );
};

export default App;
