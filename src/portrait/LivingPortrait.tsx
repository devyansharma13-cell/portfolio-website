import { useEffect, useRef, useState, type ReactNode } from 'react';
import portrait from './frames/rest.webp';
import { mountPortrait } from './living';
import { portraitFrames } from './frames';

export function LivingPortrait({ children }: { children: (portrait: ReactNode) => ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const fly = useRef<SVGSVGElement>(null);
  const hand = useRef<SVGSVGElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (wrap.current && canvas.current && fly.current && hand.current) {
      return mountPortrait(wrap.current, canvas.current, fly.current, hand.current, setLive);
    }
  }, []);

  return (
    <div
      className="hero-portrait-wrap"
      ref={wrap}
      data-live={live}
      role={live ? 'group' : undefined}
      tabIndex={live ? 0 : undefined}
      aria-label={live ? 'Interactive portrait. Drag to stretch. Tap the hair or press Enter to change its color.' : undefined}
    >
      {children(
        <>
          <img
            className="portrait-poster"
            src={portraitFrames.get('closed') ?? portrait}
            alt="Black-and-white portrait from the supplied photograph"
            aria-hidden={live}
            width={680}
            height={680}
            draggable={false}
            fetchPriority="high"
          />
          <canvas id="faceGl" ref={canvas} aria-hidden="true" />
          <span className="portrait-grip" aria-hidden="true" />
          <div id="faceProps" aria-hidden="true">
            <svg id="faceFly" ref={fly} viewBox="0 0 32 32">
              <path className="wing" d="M15 15C12 9.500 4.500 8.500 2 13c2.500 4.500 10 4.500 13 2z" />
              <path className="wing r" d="M17 15c3-5.500 10.500-6.500 13-2-2.500 4.500-10 4.500-13 2z" />
              <ellipse cx="16" cy="19.500" rx="4" ry="6.500" />
              <circle cx="16" cy="11.500" r="3.300" />
            </svg>
            <svg id="faceHand" ref={hand} viewBox="0 0 32 32">
              <path className="open" d="M10.500 16.500V8.200a1.800 1.800 0 0 1 3.600 0V14v-8a1.800 1.800 0 0 1 3.600 0V14 7a1.800 1.800 0 0 1 3.600 0v8-5a1.800 1.800 0 0 1 3.600 0v10.500c0 5-3.400 8.500-8.400 8.500-3.600 0-5.700-1.600-7.600-4.600l-3.500-5.600c-.6-1 .1-2.200 1.200-2.400 1-.2 1.900.2 2.600 1z" />
              <path className="grab" d="M10.500 17v-3.300a1.800 1.800 0 0 1 3.600 0V14v-1.800a1.800 1.800 0 0 1 3.600 0V14v-1.300a1.800 1.800 0 0 1 3.600 0V14v-.3a1.800 1.800 0 0 1 3.600 0v6.800c0 5-3.400 8.500-8.400 8.500-3.600 0-5.700-1.600-7.600-4.600l-2.300-3.700c-.6-1 .1-2.200 1.200-2.400 1-.2 1.900.2 2.700 1z" />
            </svg>
          </div>
        </>,
      )}
    </div>
  );
}
