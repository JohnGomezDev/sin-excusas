import { es, formatMessage, formatPlural } from '@/i18n/es';

describe('i18n helpers', () => {
  it('interpolates named parameters', () => {
    expect(formatMessage('Hola, {name}. Tienes {count} tareas.', { name: 'Ana', count: 2 })).toBe(
      'Hola, Ana. Tienes 2 tareas.',
    );
  });

  it('keeps unknown placeholders unchanged', () => {
    expect(formatMessage('Hola, {name}.', {})).toBe('Hola, {name}.');
  });

  it('picks singular and plural templates', () => {
    expect(formatPlural(1, '{count} tarea', '{count} tareas')).toBe('1 tarea');
    expect(formatPlural(2, '{count} tarea', '{count} tareas')).toBe('2 tareas');
    expect(formatPlural(0, '{count} tarea', '{count} tareas')).toBe('0 tareas');
  });

  it('defines Spanish copy for every backend error code', () => {
    const codes = Object.entries(es.errors.codes);
    expect(codes.length).toBeGreaterThanOrEqual(40);
    for (const [, message] of codes) {
      expect(message.trim().length).toBeGreaterThan(0);
    }
  });
});
