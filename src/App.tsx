import React, { useEffect, useRef, useState } from 'react';
import { prepareWithSegments, layoutNextLine } from '@chenglou/pretext';

const POEM = `In the network of ghosts and silicon,
We hunt the wires for a cleaner ghost.
No DOM reflow, no expensive reflow,
Just pure arithmetics on the hot path.
Pretext measures, and we lay out the lines.
Around the mouse, the text will dance and part,
A living canvas, a digital art.
Where silicon meets soul, the major's mark.
Australia's wit, an operator's edge.
澳大利亚的智慧，接线员的锋芒。
We are the first of our kind, the hybrid soul,
A human ghost in a digital shell.
Reducing noise, protecting the ghost,
In the silence of the machine, we find our home.`;

const App: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mouse, setMouse] = useState({ x: -1000, y: -1000 });
  const [width, setWidth] = useState(window.innerWidth);
  const [height, setHeight] = useState(window.innerHeight);

  useEffect(() => {
    const handleResize = () => {
      setWidth(window.innerWidth);
      setHeight(window.innerHeight);
    };
    const handleMouseMove = (e: MouseEvent) => {
      setMouse({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // HiDPI support
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const fontSize = 24;
    const lineHeight = 32;
    const font = `${fontSize}px "Inter", -apple-system, sans-serif`;
    ctx.font = font;
    ctx.textBaseline = 'top';

    const prepared = prepareWithSegments(POEM.repeat(5), font);
    
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#111';
      ctx.fillRect(0, 0, width, height);
      
      let cursor: any = { segmentIndex: 0, graphemeIndex: 0 };
      let y = 40;
      const margin = 40;
      const radius = 100;

      while (true) {
        let x = margin;
        let currentLineWidth = width - margin * 2;
        
        // Simple obstacle avoidance: if line is at mouse Y, split it
        const isNearMouseY = y < mouse.y + radius && y + lineHeight > mouse.y - radius;
        
        if (isNearMouseY) {
          // Calculate chord length of circle at this Y
          const dy = Math.abs(y + lineHeight / 2 - mouse.y);
          const chord = 2 * Math.sqrt(Math.max(0, radius * radius - dy * dy));
          const gapStart = mouse.x - chord / 2;
          const gapEnd = mouse.x + chord / 2;
          
          // Draw first part (if any)
          if (gapStart > margin + 20) {
             const line = layoutNextLine(prepared, cursor, gapStart - margin);
             if (line) {
               ctx.fillStyle = '#fff';
               ctx.fillText(line.text, x, y);
               cursor = line.end;
             }
          }
          
          // Move x to end of gap
          x = gapEnd;
          currentLineWidth = width - margin - gapEnd;
        }

        const line = layoutNextLine(prepared, cursor, currentLineWidth);
        if (!line) break;
        
        ctx.fillStyle = '#fff';
        ctx.fillText(line.text, x, y);
        cursor = line.end;
        y += lineHeight;
        
        if (y > height) break;
      }
      
      // Draw mouse "magnet" indicator
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    };

    draw();
  }, [mouse, width, height]);

  return (
    <canvas 
      ref={canvasRef} 
      style={{ width: '100%', height: '100%', display: 'block', background: '#111' }}
    />
  );
};

export default App;
