import React, { useEffect, useRef } from 'react';
import { computeParabolicFrame, type ParabolicFlightSpec } from '../game/flight';
import { ClutterArtwork } from './ClutterArtwork';

export type FlightKind = 'to_box' | 'to_tray' | 'drag_tuck' | 'spring_back' | 'auto_sweep';

export interface ActiveFlight {
  id: number;
  variantId: string;
  width: number;
  height: number;
  kind: FlightKind;
  spec: ParabolicFlightSpec;
  startTime: number;
  durationMs: number;
  onArrive?: () => void;
}

interface FlyingItemsLayerProps {
  flights: ActiveFlight[];
  onFlightComplete: (id: number) => void;
}

/**
 * Zero-rerender 60fps parabolic flying-item overlay.
 * Updates transform/opacity directly via DOM refs inside requestAnimationFrame
 * so rapid clicking can launch multiple smooth arcs simultaneously without stutter.
 */
export const FlyingItemsLayer: React.FC<FlyingItemsLayerProps> = ({ flights, onFlightComplete }) => {
  const wrapperRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const shadowRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const flightsRef = useRef<ActiveFlight[]>(flights);
  const completedIdsRef = useRef<Set<number>>(new Set());
  const onCompleteRef = useRef(onFlightComplete);

  flightsRef.current = flights;
  onCompleteRef.current = onFlightComplete;

  // Clean up completedIds set when flights unmount
  useEffect(() => {
    const activeIds = new Set(flights.map((f) => f.id));
    for (const id of completedIdsRef.current) {
      if (!activeIds.has(id)) {
        completedIdsRef.current.delete(id);
      }
    }
  }, [flights]);

  useEffect(() => {
    if (flights.length === 0) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;

    const step = (now: number) => {
      const current = flightsRef.current;
      if (current.length === 0) return;

      let anyRemaining = false;

      for (const flight of current) {
        if (completedIdsRef.current.has(flight.id)) continue;

        const elapsed = now - flight.startTime;
        const progress = prefersReducedMotion
          ? 1
          : flight.durationMs <= 0
            ? 1
            : Math.min(1, Math.max(0, elapsed / flight.durationMs));

        const frame = computeParabolicFrame(flight.spec, progress);
        const wrapper = wrapperRefs.current.get(flight.id);
        if (wrapper) {
          const left = frame.x - flight.width / 2;
          const top = frame.y - flight.height / 2;
          wrapper.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0) scale(${frame.scale.toFixed(3)}) rotate(${frame.rotation.toFixed(1)}deg)`;
          wrapper.style.opacity = frame.opacity.toFixed(3);
        }

        const shadow = shadowRefs.current.get(flight.id);
        if (shadow) {
          shadow.style.transform = `translateX(-50%) translateY(${frame.shadowOffsetY.toFixed(1)}px) scale(${frame.shadowScale.toFixed(3)})`;
          shadow.style.opacity = frame.shadowOpacity.toFixed(3);
        }

        if (progress >= 1) {
          completedIdsRef.current.add(flight.id);
          flight.onArrive?.();
          onCompleteRef.current(flight.id);
        } else {
          anyRemaining = true;
        }
      }

      if (anyRemaining) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    // Position initial frame immediately so first paint is never at (0, 0)
    step(performance.now());
    rafId = window.requestAnimationFrame(step);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [flights.length]);

  if (flights.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      {flights.map((flight) => {
        const init = computeParabolicFrame(flight.spec, 0);
        const initLeft = init.x - flight.width / 2;
        const initTop = init.y - flight.height / 2;

        return (
          <div
            key={flight.id}
            data-testid="flying-item"
            data-flight-kind={flight.kind}
            ref={(el) => {
              if (el) {
                wrapperRefs.current.set(flight.id, el);
              } else {
                wrapperRefs.current.delete(flight.id);
              }
            }}
            className="pointer-events-none fixed left-0 top-0 will-change-transform"
            style={{
              width: `${flight.width}px`,
              height: `${flight.height}px`,
              transform: `translate3d(${initLeft.toFixed(1)}px, ${initTop.toFixed(1)}px, 0) scale(${init.scale.toFixed(3)}) rotate(${init.rotation.toFixed(1)}deg)`,
              opacity: init.opacity,
            }}
          >
            {/* Dynamic altitude drop shadow */}
            <div
              ref={(el) => {
                if (el) {
                  shadowRefs.current.set(flight.id, el);
                } else {
                  shadowRefs.current.delete(flight.id);
                }
              }}
              className="absolute bottom-0 left-1/2 h-3.5 w-3/4 rounded-full bg-[#3A2210] blur-[4px]"
              style={{
                transform: `translateX(-50%) translateY(${init.shadowOffsetY}px) scale(${init.shadowScale})`,
                opacity: init.shadowOpacity,
              }}
            />
            <div className="relative h-full w-full drop-shadow-[0_10px_14px_rgba(58,34,16,0.34)]">
              <ClutterArtwork variantId={flight.variantId} />
            </div>
          </div>
        );
      })}
    </div>
  );
};
