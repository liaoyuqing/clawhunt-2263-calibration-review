import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { Account } from '../types';

const NAV = [
  { key: 'overview', label: '工作台概览', path: '/calibration/runs' },
  { key: 'runs', label: '校准运行', path: '/calibration/runs' },
  { key: 'versions', label: '权重版本', path: '/calibration/runs' },
  { key: 'shadow', label: '影子运行', path: '/calibration/runs' },
  { key: 'audit', label: '操作审计', path: '/calibration/runs' },
];

export function AppShell({ account, children }: { account: Account; children: ReactNode }) {
  const location = useLocation();
  const onRuns = location.pathname.startsWith('/calibration/runs');

  return (
    <div className="app-shell">
      <aside className="app-nav">
        <div className="app-nav__brand">
          会员空间平台
          <span>数据与算法工作台</span>
        </div>
        <div className="app-nav__group">健康分与匹配校准</div>
        {NAV.map((item) => (
          <Link
            key={item.key}
            to={item.path}
            className={`app-nav__item ${onRuns && item.key === 'runs' ? 'app-nav__item--active' : ''}`}
          >
            <span>{item.label}</span>
          </Link>
        ))}
      </aside>
      <div className="app-main">
        <header className="app-header">
          <div className="app-header__title">健康分与匹配校准 / 校准结果评审</div>
          <div className="app-header__right">
            <span style={{ color: '#5c6470' }}>当前身份：{account.name}</span>
            <span style={{ background: '#eef0f4', borderRadius: 10, padding: '2px 8px', fontSize: 12 }}>{account.role}</span>
          </div>
        </header>
        <div className="page">{children}</div>
      </div>
    </div>
  );
}

