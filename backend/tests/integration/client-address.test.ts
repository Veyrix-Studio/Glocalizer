import { describe, expect, it } from 'vitest';
import request from 'supertest';
process.env.NODE_ENV = 'production';
process.env.RATE_LIMIT_MAX_REQUESTS = '2';
const { createApp } = await import('../../src/app.js');
const app = createApp();

// Render에 도착하는 X-Forwarded-For: (방문자가 보낸 값,) 방문자, Cloudflare
const visit = (forwardedFor: string) => request(app).get('/api/v1/site-status').set('X-Forwarded-For', forwardedFor);

describe('visitor address behind Cloudflare and Render', () => {
  it('counts each visitor separately even when they share a Cloudflare address', async () => {
    for (let i = 0; i < 2; i++) expect((await visit('198.51.100.1, 172.68.0.1')).status).toBe(200);
    expect((await visit('198.51.100.1, 172.68.0.1')).status).toBe(429);
    expect((await visit('198.51.100.2, 172.68.0.1')).status).toBe(200);
  });
  it('keeps counting one visitor across Cloudflare addresses and forged entries', async () => {
    expect((await visit('198.51.100.3, 172.68.0.1')).status).toBe(200);
    expect((await visit('203.0.113.9, 198.51.100.3, 172.68.0.2')).status).toBe(200);
    expect((await visit('203.0.113.10, 198.51.100.3, 172.68.0.3')).status).toBe(429);
  });
});
