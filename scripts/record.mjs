import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const BASE = process.env.SHOT_BASE ?? 'http://localhost:4173';
const OUT = resolve(process.cwd(), 'docs/recording');
mkdirSync(OUT, { recursive: true });

// 录一段 20 秒左右的真实交互：列表演进到详情，无权限账号看不到审批，
// 再换审批人账号打开回滚弹窗并勾选。录屏比截图更能证明状态是操作出来的。
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: OUT, size: { width: 1440, height: 900 } },
  locale: 'zh-CN',
  timezoneId: 'Asia/Shanghai',
});
const page = await context.newPage();
const wait = (ms) => page.waitForTimeout(ms);

await page.goto(`${BASE}/calibration/runs`, { waitUntil: 'networkidle' });
await wait(1200);
await page.getByText('CAL-2026-1121').first().click();
await wait(1200);
await page.mouse.wheel(0, 700);
await wait(1100);
await page.mouse.wheel(0, 900);
await wait(1100);

// 换成只有 review 权限的账号：审批与回滚按钮应当整块消失
await page.goto(`${BASE}/calibration/runs/run-1121?as=u-3003`, { waitUntil: 'networkidle' });
await wait(1000);
await page.getByTestId('action-section').scrollIntoViewIfNeeded();
await wait(1600);

// 换成审批人账号：打开回滚二次确认，读出影响企业数，勾选后按钮才可用
await page.goto(`${BASE}/calibration/runs/run-1121?as=u-3002`, { waitUntil: 'networkidle' });
await wait(900);
await page.getByTestId('rollback-btn').scrollIntoViewIfNeeded();
await wait(500);
await page.getByTestId('rollback-btn').click();
await wait(1500);
await page.getByText('我已知悉影响范围，并确认在业务低峰期执行').click();
await wait(1400);

await context.close();
await browser.close();

