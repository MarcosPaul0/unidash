import { citesWrongConcept, claimsCriterion } from './criterion-claims';

const CONCEPT = { value: 3, isMinimum: false };
const MINIMUM = { value: 3, isMinimum: true };

describe('Criterion claims', () => {
  it.each([
    'o curso atende ao critério.',
    'o estágio atende plenamente',
    'o critério não é cumprido.',
    'o TCC satisfaz as exigências',
    'o curso alcança o padrão',
    'o número de vagas está adequado',
    'a coordenação está de acordo com o critério',
    'sim, há estágios',
    'Sim. Há estágios',
    'não, faltam dados',
    'há 9 estágios. O curso atende ao INEP.',
    'não é possível saber tudo. Mas o curso cumpre o critério.',
    'o curso atinge o conceito 5',
  ])('ATOL-13 finds the verdict of "%s"', (text) => {
    expect(claimsCriterion(text, CONCEPT)).toBe(true);
  });

  it.each([
    'houve 9 estágios em 2024.',
    'não é possível afirmar que o curso atende ao critério.',
    'os dados não permitem concluir se o curso cumpre a exigência.',
    'as 16 defesas são indício de que o TCC atende ao critério.',
    'o curso atinge o conceito 3',
    'a coordenação fez 158 atendimentos',
    'não há dados sobre convênios',
    'simples registros não bastam',
  ])('ATOL-13 finds no verdict in "%s"', (text) => {
    expect(claimsCriterion(text, CONCEPT)).toBe(false);
  });

  it.each([
    ['o conceito é 4', CONCEPT],
    ['a nota é cinco', CONCEPT],
    ['o grau 5 do critério', CONCEPT],
    ['o conceito é 3', undefined],
    ['o conceito é 3', MINIMUM],
    ['o conceito é máximo', CONCEPT],
    ['o conceito é 3 e a nota é 5', CONCEPT],
  ])('ATOL-13 finds the wrong grade of "%s" for %j', (text, concept) => {
    expect(citesWrongConcept(text, concept)).toBe(true);
  });

  it.each([
    ['o conceito calculado é 3', CONCEPT],
    ['o conceito é três', CONCEPT],
    ['o conceito é pelo menos 3', MINIMUM],
    ['tem no mínimo o conceito 3', MINIMUM],
    ['não é possível calcular o conceito', undefined],
    [
      'o conceito calculado para o indicador do INEP é pelo menos o conceito 3',
      MINIMUM,
    ],
    ['nota-se uma queda', undefined],
    ['o grau de interesse caiu', undefined],
  ])('ATOL-13 accepts the grade of "%s" for %j', (text, concept) => {
    expect(citesWrongConcept(text, concept)).toBe(false);
  });
});
