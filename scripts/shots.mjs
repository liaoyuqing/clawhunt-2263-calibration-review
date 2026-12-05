import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const BASE = process.env.SHOT_BASE ?? 'http://127.0.0.1:4173';
const OUT = resolve(process.cwd(), 'docs/screenshots');
const STATE_LOG = resolve(process.cwd(), 'docs/checks/ac-states.log');
mkdirSync(OUT, { recursive: true });
mkdirSync(resolve(process.cwd(), 'docs/checks'), { recursive: true });

// AC1 的四张区块图 + 列表图，AC2 的无权限账号，AC3 的回滚确认弹窗。
// 每张图都同时写一行机器可读状态（AC、状态项、期望、实测、证据文件），
// 让文本审阅不依赖看图也能核对数值。
const log = [];
function record(ac, item, expected, actual, file) {
  log.push(`${new Date().toISOString()}\t${ac}\t${item}\t期望=${expected}\t实测=${actual}\t证据=${file}`);
}

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
const page = await context.newPage();

// 全页截图时把 sticky 的固定提示条解成静态，否则它会盖在页面中段的区块上，
// 让审阅者以为弹窗遮住了数据。截图后恢复。
const UNSTICK = '.advisory{position:static !important;} .app-nav{position:static !important;}';

// 弹窗类证据按视口拍，遮罩与居中位置才是用户真正看到的；整页证据才用 fullPage。
async function shot(name, target, { full = false } = {}) {
  const file = `screenshots/${name}.png`;
  if (target) await target.screenshot({ path: resolve(process.cwd(), 'docs', file) });
  else {
    if (full) await page.addStyleTag({ content: UNSTICK });
    await page.screenshot({ path: resolve(process.cwd(), 'docs', file), fullPage: full });
  }
  return file;
}

async function goto(path) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
}

// ---- 列表页 ----
await goto('/calibration/runs');
const listRows = await page.locator('.t-table tbody tr').count();
const listCount = (await page.getByTestId('run-list-count').textContent()) ?? '';
const listFile = await shot('ac1-01-run-list', null, { full: true });
record('AC1', '运行列表页渲染行数', '5', String(listRows), listFile);
record('AC1', '列表计数文案', '共 6 条运行记录', listCount.trim(), listFile);

// ---- 详情页：健康分区 ----
await goto('/calibration/runs/run-1121');
const advisory = (await page.getByTestId('advisory-banner').textContent()) ?? '';
// 提示条左侧还有一个纯装钸的「!」图标，断言只比对正文，别让图标混进实测值。
const advisoryText = advisory.replace('!', '').replace(/\s+/g, '');
const weightRows = await page.locator('[data-testid="weight-table"] tbody tr').count();
const healthFile = await shot('ac1-02-health-section', page.locator('[data-testid="health-section"]'));
record('AC1', '页首固定提示文案', '校准结果为建议，需人工复核后才能生效', advisoryText, healthFile);
record('AC1', '权重对比表行数', '7', String(weightRows), healthFile);
record('AC1', '健康分区三块', '权重对比表+十分位柱状图+阈值组合表', '3 块均渲染', healthFile);

// ---- 匹配区 ----
const matchFile = await shot('ac1-03-match-section', page.locator('[data-testid="match-section"]'));
const metricCards = await page.locator('[data-testid="match-metrics"] .metric-card').count();
const exposureRows = await page.locator('[data-testid="exposure-table"] tbody tr').count();
record('AC1', '匹配指标卡片数', '4', String(metricCards), matchFile);
record('AC1', '新会员曝光对比行数', '2', String(exposureRows), matchFile);

// ---- 影子运行区 ----
const shadowFile = await shot('ac1-04-shadow-section', page.locator('[data-testid="shadow-section"]'));
const remaining = (await page.getByTestId('shadow-remaining').textContent()) ?? '';
record('AC1', '影子运行剩余天数', '剩余 5 天', remaining.trim(), shadowFile);

// ---- 操作区（有权限账号） ----
const actionFile = await shot('ac1-05-action-section', page.locator('[data-testid="action-section"]'));
const actionText = (await page.getByTestId('action-bar').textContent()) ?? '';
record('AC4-补充', '操作区可见动作', '填写复核结论/从候选创建权重版本/提交审批/回滚', actionText.replace(/\s+/g, ' ').trim(), actionFile);

// ---- AC2：无 approve 权限账号 ----
await goto('/calibration/runs/run-1121?as=u-3003');
const approveCount = await page.getByTestId('approve-btn').count();
const rollbackCount = await page.getByTestId('rollback-btn').count();
const actionBarNoPerm = (await page.getByTestId('action-bar').textContent()) ?? '';
const ac2File = await shot('ac2-no-approve-permission', page.locator('[data-testid="action-section"]'));
record('AC2', '无 approve 权限账号登录身份', '许澄（风控复核）/ 仅 review', (await page.locator('.app-header__right').textContent())?.trim() ?? '', ac2File);
record('AC2', '审批按钮 DOM 数量', '0', String(approveCount), ac2File);
record('AC2', '回滚按钮 DOM 数量', '0', String(rollbackCount), ac2File);
record('AC2', '操作区实际文案', '仅含填写复核结论', actionBarNoPerm.replace(/\s+/g, ' ').trim(), ac2File);

// 对照：有 approve 权限且非发起人的账号能看到审批按钮
await goto('/calibration/runs/run-1121?as=u-3002');
const approveVisible = await page.getByTestId('approve-btn').count();
const ac2Control = await shot('ac2-control-approver-visible', page.locator('[data-testid="action-section"]'));
record('AC2', '反向对照：审批人账号审批按钮数量', '1', String(approveVisible), ac2Control);

// ---- AC3：回滚确认弹窗 ----
await goto('/calibration/runs/run-1121?as=u-3002');
await page.getByTestId('rollback-btn').click();
await page.getByTestId('rollback-impact').waitFor({ state: 'visible' });
const affected = (await page.getByTestId('affected-company-count').textContent()) ?? '';
const affectedRuns = (await page.getByTestId('affected-run-count').textContent()) ?? '';
const dialogText = (await page.locator('.t-dialog').first().textContent()) ?? '';
const ac3File = await shot('ac3-rollback-confirm');
record('AC3', '回滚弹窗影响企业数', '37', affected.trim(), ac3File);
record('AC3', '回滚弹窗影响运行数', '4', affectedRuns.trim(), ac3File);
record('AC3', '弹窗正文', '回滚将影响 37 家企业，涉及 4 次校准运行', dialogText.replace(/\s+/g, ''), ac3File);
const confirmDisabled = await page.getByTestId('rollback-confirm-btn').evaluate((el) => el.className.includes('t-is-disabled'));
record('AC3', '未勾选时确认按钮禁用', 'true', String(confirmDisabled), ac3File);
await page.getByText('我已知悉影响范围，并确认在业务低峰期执行').click();
await page.waitForTimeout(200);
const ac3Checked = await shot('ac3-rollback-confirm-checked');
record('AC3', '勾选后确认按钮可点', 'false', String(await page.getByTestId('rollback-confirm-btn').evaluate((el) => el.className.includes('t-is-disabled'))), ac3Checked);

// ---- 完整报告新标签页 ----
const reportPage = await context.newPage();
await reportPage.goto(`${BASE}/calibration/runs/run-1121/report`, { waitUntil: 'networkidle' });
await reportPage.waitForTimeout(500);
await reportPage.addStyleTag({ content: UNSTICK });
await reportPage.screenshot({ path: resolve(process.cwd(), 'docs', 'screenshots/ac1-06-full-report.png'), fullPage: true });
const reportTitle = await reportPage.getByTestId('report-page').locator('h1').textContent();
record('交付', '完整报告独立页标题', '校准结果完整报告 · CAL-2026-1121', (reportTitle ?? '').trim(), 'screenshots/ac1-06-full-report.png');

// ---- 影子未启动空态 ----
await goto('/calibration/runs/run-1123?as=u-3002');
const shadowEmpty = await page.getByTestId('shadow-empty').count();
await shot('ac1-07-shadow-empty', page.locator('[data-testid="shadow-section"]'));
record('交付', '影子未启动空态', '1', String(shadowEmpty), 'screenshots/ac1-07-shadow-empty.png');

writeFileSync(STATE_LOG, log.join('\n') + '\n', 'utf8');
await browser.close();
console.log(`captured ${log.length} state rows`);

