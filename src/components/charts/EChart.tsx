import { useEffect, useRef, useState, type ReactNode } from 'react';
import { canvasAvailable, echarts } from './register';

interface EChartProps {
  option: Record<string, unknown>;
  height?: number;
  ariaLabel: string;
  fallback: ReactNode;
}

// 图表在无 canvas 的环境（jsdom、受限浏览器）下降级为同样数据的可读视图，
// 保证测试与截图降级路径都能核对数值，而不是留下空白画布。
export function EChart({ option, height = 260, ariaLabel, fallback }: EChartProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [usable] = useState(() => canvasAvailable());

  useEffect(() => {
    if (!usable || !hostRef.current) return undefined;
    const chart = echarts.init(hostRef.current, undefined, { renderer: 'canvas' });
    chart.setOption(option);
    const onResize = () => chart.resize();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      chart.dispose();
    };
  }, [option, usable]);

  if (!usable) {
    return (
      <div className="chart-fallback" role="img" aria-label={ariaLabel}>
        {fallback}
      </div>
    );
  }

  return <div className="chart-box" style={{ height }} ref={hostRef} role="img" aria-label={ariaLabel} />;
}

