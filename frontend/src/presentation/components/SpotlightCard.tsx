/**
 * Componente visual reutilizable (`SpotlightCard`): efecto de iluminación especular
 * reactiva al cursor estilo Linear / Raycast.
 *
 * Usa variables CSS (`--mx`, `--my`) directamente sobre el nodo DOM sin provocar
 * re-renders de React, manteniendo 60 fps fluidos y profundidad táctil sutil.
 */

import { type MouseEvent, type ReactNode, useRef } from "react";

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  asButton?: boolean;
}

export function SpotlightCard({
  children,
  className = "",
  onClick,
  asButton = false,
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement | HTMLButtonElement | null>(null);

  const handleMouseMove = (event: MouseEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    el.style.setProperty("--my", `${event.clientY - rect.top}px`);
  };

  if (asButton) {
    return (
      <button
        ref={ref as React.RefObject<HTMLButtonElement>}
        type="button"
        onMouseMove={handleMouseMove}
        onClick={onClick}
        className={`linear-spotlight matte-surface text-left ${className}`}
      >
        {children}
      </button>
    );
  }

  return (
    <div
      ref={ref as React.RefObject<HTMLDivElement>}
      onMouseMove={handleMouseMove}
      onClick={onClick}
      className={`linear-spotlight matte-surface ${className}`}
    >
      {children}
    </div>
  );
}
