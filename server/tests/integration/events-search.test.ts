import request from 'supertest';
import { createApp } from '../../src/app';
import { EventModel } from '../../src/models/event.model';
import { useTestDatabase } from '../helpers/db';
import { createUserWithToken, daysFromNow, eventPayload } from '../helpers/factories';

useTestDatabase();

const app = createApp();
let auth: string;

beforeEach(async () => {
  auth = (await createUserWithToken('user')).auth;
  await EventModel.create([
    eventPayload({ code: 'ROCK', name: 'Rock Night', venue: 'Phoenix Arena, Mumbai', category: 'concert', price: 1500, dateTime: daysFromNow(5) }),
    eventPayload({ code: 'JSCONF', name: 'JS Conf India', venue: 'Expo Centre, Pune', category: 'conference', price: 3000, dateTime: daysFromNow(20) }),
    eventPayload({ code: 'IPL', name: 'Cricket Final', venue: 'Wankhede Stadium, Mumbai', category: 'sports', price: 800, dateTime: daysFromNow(40) }),
    eventPayload({ code: 'HAMLET', name: 'Hamlet (rock opera)', venue: 'Prithvi Theatre', category: 'theatre', price: 0, dateTime: daysFromNow(60) }),
    eventPayload({ code: 'OLD', name: 'Rock Night 2019', venue: 'Phoenix Arena, Mumbai', category: 'concert', price: 900, dateTime: daysFromNow(-30) }),
  ]);
});

async function search(query: Record<string, string | number>) {
  const res = await request(app).get('/api/events/search').query(query).set('Authorization', auth);
  return { res, codes: (res.body.events ?? []).map((e: { code: string }) => e.code) };
}

describe('GET /api/events/search', () => {
  it('returns all upcoming events when no filters are given', async () => {
    const { res, codes } = await search({});

    expect(res.status).toBe(200);
    expect(codes).toEqual(['ROCK', 'JSCONF', 'IPL', 'HAMLET']);
  });

  it('matches name case-insensitively and partially', async () => {
    const { codes } = await search({ name: 'ROCK' });

    expect(codes).toEqual(['ROCK', 'HAMLET']);
  });

  it('treats regex characters in the search text literally', async () => {
    const { res, codes } = await search({ name: '(rock' });

    expect(res.status).toBe(200);
    expect(codes).toEqual(['HAMLET']);
  });

  it('filters by venue', async () => {
    const { codes } = await search({ venue: 'mumbai' });

    expect(codes).toEqual(['ROCK', 'IPL']);
  });

  it('filters by category', async () => {
    const { codes } = await search({ category: 'conference' });

    expect(codes).toEqual(['JSCONF']);
  });

  it('filters by date range (inclusive)', async () => {
    const { codes } = await search({ from: daysFromNow(10).toISOString(), to: daysFromNow(45).toISOString() });

    expect(codes).toEqual(['JSCONF', 'IPL']);
  });

  it('filters by price range (inclusive, free events included)', async () => {
    const { codes } = await search({ minPrice: 0, maxPrice: 1500 });

    expect(codes).toEqual(['ROCK', 'IPL', 'HAMLET']);
  });

  it('combines filters', async () => {
    const { codes } = await search({ venue: 'mumbai', maxPrice: 1000 });

    expect(codes).toEqual(['IPL']);
  });

  it('never returns events that already started, even with an earlier "from"', async () => {
    const { codes } = await search({ name: 'rock night', from: daysFromNow(-60).toISOString() });

    expect(codes).toEqual(['ROCK']);
  });

  it.each([
    ['unknown category', { category: 'circus' }],
    ['non-numeric price', { minPrice: 'cheap' }],
    ['negative price', { minPrice: -5 }],
    ['inverted price range', { minPrice: 500, maxPrice: 100 }],
    ['invalid date', { from: 'next week' }],
    ['inverted date range', { from: daysFromNow(10).toISOString(), to: daysFromNow(1).toISOString() }],
  ])('rejects %s with a validation error', async (_label, query) => {
    const { res } = await search(query as Record<string, string | number>);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
