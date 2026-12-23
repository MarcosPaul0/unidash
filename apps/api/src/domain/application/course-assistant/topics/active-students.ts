import type { CourseActiveStudentsData } from '@/domain/entities/course-active-students-data';
import type { TopicFact } from '../assistant-topic';
import { joinList } from '../years';
import { yearFact } from './topic-facts';

/** O registro do semestre mais recente. */
export function latestActiveStudents(records: CourseActiveStudentsData[]) {
  const order = ({ year, semester }: CourseActiveStudentsData) =>
    year * 2 + (semester === 'second' ? 1 : 0);

  return [...records].sort((a, b) => order(b) - order(a)).at(0) ?? null;
}

/** O modelo não calcula: a distribuição e a idade do ingresso já vão prontas. */
export function ingressFacts({
  year,
  activeStudentsByIngress,
}: CourseActiveStudentsData): TopicFact[] {
  const groups = activeStudentsByIngress
    .filter(({ numberOfStudents }) => numberOfStudents > 0)
    .sort((a, b) => b.ingressYear - a.ingressYear);
  const oldest = groups.at(-1);

  if (!oldest) {
    return [];
  }

  const { ingressYear, numberOfStudents } = oldest;
  const age = year - ingressYear;
  const distance =
    age === 0
      ? 'no mesmo ano'
      : `${age} ${age === 1 ? 'ano' : 'anos'} antes de ${year}`;

  return [
    yearFact(
      'oldestIngress',
      year,
      numberOfStudents,
      `Os alunos ativos mais antigos em ${year} ingressaram em ${ingressYear}, ${distance} (${numberOfStudents} ${numberOfStudents === 1 ? 'aluno' : 'alunos'})`,
    ),
    yearFact(
      'activesByIngress',
      year,
      groups.length,
      `Dos alunos ativos em ${year}, ${joinList(groups.map((group) => `${group.numberOfStudents} ${group.numberOfStudents === 1 ? 'ingressou' : 'ingressaram'} em ${group.ingressYear}`))}`,
    ),
  ];
}

/** A pergunta pode citar o ano de ingresso, e não o da contagem. */
export function askedIngressFacts(
  records: CourseActiveStudentsData[],
  askedYears: number[],
): TopicFact[] {
  const latest =
    latestActiveStudents(
      records.filter(({ year }) => askedYears.includes(year)),
    ) ?? latestActiveStudents(records);

  if (!latest) {
    return [];
  }

  return latest.activeStudentsByIngress
    .filter(
      ({ ingressYear }) =>
        ingressYear !== latest.year && askedYears.includes(ingressYear),
    )
    .map(({ ingressYear, numberOfStudents }) => ({
      id: `askedIngress_${ingressYear}`,
      kind: 'askedIngress',
      value: numberOfStudents,
      period: String(latest.year),
      text:
        numberOfStudents === 1
          ? `1 aluno que ingressou em ${ingressYear} estava ativo em ${latest.year}`
          : `${numberOfStudents} alunos que ingressaram em ${ingressYear} estavam ativos em ${latest.year}`,
    }));
}
