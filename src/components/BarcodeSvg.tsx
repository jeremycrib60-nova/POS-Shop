import React, { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';

interface BarcodeSvgProps {
  value: string;
  height?: number;
  width?: number;
  fontSize?: number;
  displayValue?: boolean;
  className?: string;
}

export const BarcodeSvg: React.FC<BarcodeSvgProps> = ({
  value,
  height = 42,
  width = 1.6,
  fontSize = 11,
  displayValue = true,
  className = '',
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current || !value.trim()) return;
    try {
      JsBarcode(svgRef.current, value.trim(), {
        format: 'CODE128',
        lineColor: '#000000',
        background: '#FFFFFF',
        width,
        height,
        displayValue,
        fontSize,
        margin: 4,
        font: 'Inter, monospace',
      });
    } catch {
      // Fallback if code contains unsupported char
    }
  }, [value, height, width, fontSize, displayValue]);

  return (
    <svg
      ref={svgRef}
      className={`max-w-full h-auto ${className}`}
      aria-label={`Código de barras ${value}`}
    />
  );
};
