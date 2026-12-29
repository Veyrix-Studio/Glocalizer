import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// 종료 동작은 SDK를 모의하면 볼 수 없어, 실제 초기화를 자식 프로세스에서 돌린다. DSN은 아무도 듣지 않는 포트다.
const monitoring = new URL('../../src/config/monitoring.ts', import.meta.url).href;
const run = (statement: string) => spawnSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e',
  `await import(${JSON.stringify(monitoring)}); console.log('ready'); setTimeout(() => process.exit(0), 6000); ${statement}`], {
  cwd: fileURLToPath(new URL('../..', import.meta.url)),
  env: { ...process.env, NODE_ENV: 'production', SENTRY_DSN: 'http://key@127.0.0.1:9/1' },
  timeout: 20_000,
});

describe('with Sentry on', () => {
  it.each([
    ['an error', "Promise.reject(new TypeError('x'));"],
    ['an AbortError', "Promise.reject(new DOMException('x', 'AbortError'));"],
  ])('an unhandled rejection of %s still ends the process', (_, statement) => {
    const result = run(statement);
    // ready가 없으면 초기화를 불러오다 죽은 것이라 종료 코드 1이 아무것도 말해 주지 않는다.
    expect(String(result.stdout), String(result.stderr)).toContain('ready');
    expect(result.status, String(result.stderr)).toBe(1);
  }, 30_000);
});
