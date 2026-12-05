import { describe, expect, it } from 'vitest';
import { daysBetween, formatInt, formatPercent, formatRatio, formatSigned } from './format';

describe('数值格式化', () => {
  it('差值在 0 附近时退化为破折号，避免把噪声写成 +0.000', () => {
    expect(formatSigned(0.0004)).toBe('—');
    expect(formatSigned(-0.0004)).toBe('—');
    expect(formatSigned(0.0005)).toBe('+0.001');
    expect(formatSigned(-0.021)).toBe('-0.021');
  });

  it('三位小数的比率与一位小数的百分比各自独立取整', () => {
    expect(formatRatio(0.7284)).toBe('0.728');
    expect(formatPercent(0.8192)).toBe('81.9%');
  });

  it('企业数使用千分位，四位数不丢分隔符', () => {
    expect(formatInt(37)).toBe('37');
    expect(formatInt(2700)).toBe('2,700');
  });

  it('剩余观察天数按自然日向下取整，不受时分秒影响', () => {
    const start = '2026-11-21T09:00:00+08:00';
    expect(daysBetween(start, new Date('2026-11-26T08:59:00+08:00'))).toBe(4);
    expect(daysBetween(start, new Date('2026-11-26T09:00:00+08:00'))).toBe(5);
  });
});

