import { ApiError, apiRequest, setAuthToken } from './client';

function mockFetch(status: number, body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
  setAuthToken(null);
});

describe('apiRequest', () => {
  it('sends JSON and the bearer token, and returns the parsed body', async () => {
    const fetchMock = mockFetch(200, { ok: true });
    setAuthToken('abc');

    const result = await apiRequest('/api/things', { method: 'POST', body: { a: 1 } });

    expect(result).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/things');
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"a":1}');
    expect(init.headers).toMatchObject({ Authorization: 'Bearer abc', 'Content-Type': 'application/json' });
  });

  it('returns undefined for 204 responses', async () => {
    mockFetch(204, undefined);

    await expect(apiRequest('/api/things/1', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  it('throws an ApiError carrying the server error code and message', async () => {
    mockFetch(409, { error: { code: 'INSUFFICIENT_SEATS', message: 'Only 3 seats are available' } });

    const error = await apiRequest('/api/events/1/book').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, code: 'INSUFFICIENT_SEATS', message: 'Only 3 seats are available' });
  });

  it('turns network failures into a friendly ApiError', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    await expect(apiRequest('/api/events')).rejects.toMatchObject({ code: 'NETWORK_ERROR', status: 0 });
  });
});
