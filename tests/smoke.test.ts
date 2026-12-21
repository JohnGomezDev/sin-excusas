import { es } from '@/i18n/es';

describe('app copy', () => {
  it('exposes the Spanish app name', () => {
    expect(es.appName).toBe('Sin Excusas');
  });
});
