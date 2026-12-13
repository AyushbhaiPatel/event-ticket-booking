import { toQuery } from './events';

describe('toQuery', () => {
  it('drops empty filters', () => {
    expect(toQuery({ name: '', venue: undefined, category: '' })).toBe('');
  });

  it('encodes text and price filters', () => {
    expect(toQuery({ name: 'rock & roll', maxPrice: '500' })).toBe('?name=rock+%26+roll&maxPrice=500');
  });

  it('expands date-only ranges to cover whole local days', () => {
    const params = new URLSearchParams(toQuery({ from: '2031-05-01', to: '2031-05-02' }));

    expect(params.get('from')).toBe(new Date('2031-05-01T00:00:00').toISOString());
    expect(params.get('to')).toBe(new Date('2031-05-02T23:59:59.999').toISOString());
  });
});
