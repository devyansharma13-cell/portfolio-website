import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { MoveHorizontal, Pause, Play, RotateCcw } from 'lucide-react';
import type { mountPortrait } from './portrait';

const portraitDescription = 'Stylized floating 3D head of Devyansh with a textured dark quiff, defined jawline, freckles, and silver hoop earrings.';

export function Avatar() {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const controller = useRef<ReturnType<typeof mountPortrait>>(null);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    let active = true;
    import('./portrait').then(({ mountPortrait }) => {
      if (!active || !canvas.current || !stage.current) return;
      controller.current = mountPortrait(canvas.current, stage.current, setReady);
    }).catch(() => {
      if (active) setReady(false);
    });
    return () => {
      active = false;
      controller.current?.dispose();
      controller.current = null;
    };
  }, []);

  function toggleAnimation() {
    controller.current?.pause(!paused);
    setPaused(!paused);
  }

  return (
    <div className="avatar" data-available={ready}>
      <div className="avatar-orbit" aria-hidden="true">
        <span className="orbit-point orbit-point-top" />
        <span className="orbit-point orbit-point-right" />
        <span className="orbit-point orbit-point-bottom" />
        <span className="orbit-point orbit-point-left" />
      </div>
      <div className="avatar-frame">
        {!ready && <img className="avatar-poster" src="/media/devyansh-avatar.webp" alt={portraitDescription} width="836" height="756" />}
        <canvas className="avatar-canvas" ref={canvas} role={ready ? 'img' : undefined} aria-label={ready ? portraitDescription : undefined} aria-hidden={!ready} />
      </div>
      <div
        className="avatar-input"
        ref={stage}
        role={ready ? 'group' : undefined}
        aria-label={ready ? 'Rotate the 3D character' : undefined}
        aria-describedby={ready ? 'avatar-gesture' : undefined}
        tabIndex={ready ? 0 : undefined}
      />
      {ready && (
        <div className="avatar-toolbar">
          <span className="avatar-gesture" id="avatar-gesture">
            <MoveHorizontal size={15} aria-hidden="true" />
            <span>Drag to turn<span className="sr-only">, or use the left and right arrow keys when the character is focused.</span></span>
          </span>
          <button type="button" onClick={() => controller.current?.reset()} aria-label="Reset character angle" title="Reset angle">
            <RotateCcw size={14} aria-hidden="true" />
          </button>
          {!reducedMotion && (
            <button type="button" onClick={toggleAnimation} aria-label={paused ? 'Play character animation' : 'Pause character animation'} title={paused ? 'Play animation' : 'Pause animation'}>
              {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
