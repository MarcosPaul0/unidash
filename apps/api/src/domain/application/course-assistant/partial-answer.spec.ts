import { readPartialAnswer } from './partial-answer';

describe('Partial answer', () => {
  const HEAD = '{"fatos": ["a", "b"], "texto": "';

  it.each([
    ['há produção doc', 'há produção'],
    ['há produção ', 'há produção'],
    ['houve 10', 'houve'],
    ['houve 10 ', 'houve'],
    ['houve 10 1', 'houve'],
    ['houve 10 defesas ', 'houve 10 defesas'],
    ['diz \\"sim\\" e \\', 'diz "sim" e'],
    ['diz \\"sim\\" e\\u00', 'diz "sim"'],
    ['h\\u00e1 texto. Fim"}', 'há texto.'],
  ])('ASTR-06 reads only the whole words of "%s"', (written, text) => {
    expect(readPartialAnswer(HEAD + written)).toEqual({
      text,
      factIds: ['a', 'b'],
    });
  });

  it('ASTR-06 keeps growing when the model repeats a fact', () => {
    expect(
      readPartialAnswer('{"fatos": ["a", "a"], "texto": "há produção '),
    ).toEqual({ text: 'há produção', factIds: ['a'] });
  });

  it.each([
    ['nothing', ''],
    ['an open list of facts', '{"fatos": ["a", '],
    ['no text yet', '{"fatos": ["a"], "tex'],
    ['a first word still open', `${HEAD}Com`],
    ['only a number', `${HEAD}10 `],
    ['the text before the facts', '{"texto": "há produção docente", "fatos": ['],
    ['a raw line break', `${HEAD}há\nprodução docente `],
    ['an invalid escape', `${HEAD}há \\x produção docente `],
    ['a markdown fence', '```json {"fatos": ["a"], "texto": "há produção '],
    ['another shape', '[1, 2'],
  ])('ASTR-06 waits, without failing, for %s', (_, content) => {
    expect(readPartialAnswer(content)).toBeNull();
  });
});
