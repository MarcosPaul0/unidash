import { Injectable } from '@nestjs/common';
import type { StudentIncomingData } from '@/domain/entities/student-incoming-data';
import { StudentIncomingDataRepository } from '../../repositories/student-incoming-data-repository';
import type { FieldValue, ToolResult } from '../assistant-tool';
import { CategoryTool } from './category-tool';
import { countFields, type FieldNames } from './fields';

const DISCIPLINES = {
  history: ['history', 'História'],
  geography: ['geography', 'Geografia'],
  portuguese: ['portuguese', 'Português'],
  biology: ['biology', 'Biologia'],
  chemical: ['chemistry', 'Química'],
  mathematics: ['mathematics', 'Matemática'],
  physical: ['physics', 'Física'],
  english: ['english', 'Inglês'],
  technology: ['technology', 'Tecnologia'],
} satisfies FieldNames<string>;

/** Contagens do questionário: nunca as respostas de um aluno, nem a cidade. */
@Injectable()
export class IncomingStudentProfileTool extends CategoryTool<StudentIncomingData> {
  readonly name = 'get_incoming_student_profile';
  readonly description =
    'Survey of incoming students (calouros): English level, work expectation, previous education, reasons for choosing the course and the university, hobbies, technologies, assets, affinity with school subjects.';
  protected readonly category =
    'incoming_student_profile (perfil do ingressante). Each value is a number of students who answered the survey';
  readonly label = 'Perfil do ingressante';

  constructor(private repository: StudentIncomingDataRepository) {
    super();
  }

  protected load(courseId: string) {
    return this.repository.findForIndicators(courseId);
  }

  protected complete(result: ToolResult): ToolResult {
    return result.records.length === 0
      ? result
      : {
          ...result,
          limitations: [
            ...result.limitations,
            'Nem todo ingressante responde ao questionário.',
          ],
        };
  }

  protected valuesOf(answers: StudentIncomingData[]): FieldValue[] {
    const affinities = answers.flatMap(
      (data) => data.studentAffinityByDisciplineData,
    );

    return [
      {
        name: 'surveyAnswers_questionarios',
        label: 'Questionários respondidos',
        value: answers.length,
      },
      ...countFields(
        answers.map((data) => data.englishProficiencyLevel),
        {
          low: ['low_baixo', 'baixo'],
          intermediate: ['intermediate_intermediario', 'intermediário'],
          fluent: ['fluent_fluente', 'fluente'],
        },
        'englishLevel',
        'Nível de inglês',
      ),
      ...countFields(
        answers.map((data) => data.workExpectation),
        {
          employmentContract: ['employmentContract_CLT', 'CLT'],
          independentContractor: ['independentContractor_PJ', 'PJ'],
          undecided: ['undecided', 'não sabe'],
          publicSector: ['publicSector', 'empresa pública'],
          academicCareer: ['academicCareer', 'área acadêmica'],
        },
        'workExpectation',
        'Expectativa de trabalho',
      ),
      ...countFields(
        answers.map((data) => data.currentEducation),
        {
          technicalInField: ['technicalInField', 'técnica na área'],
          technicalOutField: ['technicalOutOfField', 'técnica fora da área'],
          higherInField: ['higherInField', 'superior na área'],
          higherOutField: ['higherOutOfField', 'superior fora da área'],
          none: ['none', 'nenhuma'],
        },
        'previousEducation',
        'Formação anterior',
      ),
      ...countFields(
        answers.flatMap((data) =>
          data.studentCourseChoiceReasonData.map((item) => item.choiceReason),
        ),
        {
          hobbyRelation: ['relatedToHobbies', 'relação com hobbies'],
          courseQuality: ['courseQuality', 'qualidade do curso'],
          financialReasons: ['financialReasons', 'motivos financeiros'],
          notFirstChoice: ['notFirstChoice', 'não foi a primeira opção'],
          higherEducationDesire: [
            'desireForHigherEducation',
            'desejo de graduação',
          ],
          professionalUpdate: ['professionalUpdate', 'atualização profissional'],
          sisuPreference: ['bestOptionInSISU', 'mais interessante pelo SISU'],
          other: ['other', 'outro'],
        },
        'courseChoiceReasons',
        'Motivo da escolha do curso',
      ),
      ...countFields(
        answers.flatMap((data) =>
          data.studentUniversityChoiceReasonData.map(
            (item) => item.choiceReason,
          ),
        ),
        {
          reputation: ['reputation', 'renome'],
          publicEducation: ['publicEducation', 'ensino público'],
          closeOriginCity: ['closeToHomeCity', 'perto da cidade de origem'],
          closePeople: ['closePeople', 'pessoas próximas'],
          professionalReasons: ['professionalReasons', 'motivos profissionais'],
          financialReasons: ['financialReasons', 'motivos financeiros'],
          notFirstChoice: ['notFirstChoice', 'não foi a primeira opção'],
          other: ['other', 'outro'],
        },
        'universityChoiceReasons',
        'Motivo da escolha da universidade',
      ),
      {
        name: 'preferNightClasses_noturno',
        label: 'Preferem o noturno',
        value: answers.filter((data) => data.nocturnalPreference).length,
      },
      {
        name: 'knowDifferenceBetweenRelatedCourses',
        label: 'Sabem a diferença entre os cursos da área',
        value: answers.filter((data) => data.knowRelatedCourseDifference)
          .length,
      },
      {
        name: 'readPedagogicalProject_PPC',
        label: 'Leram o projeto pedagógico',
        value: answers.filter((data) => data.readPedagogicalProject).length,
      },
      ...countFields(
        answers.flatMap((data) =>
          data.studentHobbyOrHabitData.map((item) => item.hobbyOrHabit),
        ),
        {
          videoGames: ['videoGames', 'jogos eletrônicos'],
          physicalActivity: ['physicalActivity', 'atividade física'],
          listeningMusic: ['listeningMusic', 'escutar música'],
          teamSports: ['teamSports', 'esportes coletivos'],
          moviesOrSeries: ['moviesOrSeries', 'filmes ou séries'],
          reading: ['reading', 'leitura'],
          internetBrowsing: ['internetBrowsing', 'navegar na internet'],
          playingInstrument: ['playingInstrument', 'tocar instrumento'],
          socialMedia: ['socialMedia', 'redes sociais'],
          traveling: ['traveling', 'viajar'],
          individualSports: ['individualSports', 'esportes individuais'],
          handcrafting: ['handcrafting', 'trabalhos manuais'],
          other: ['other', 'outros'],
        },
        'hobbies',
        'Hobby',
      ),
      ...countFields(
        answers.flatMap((data) =>
          data.studentTechnologyData.map((item) => item.technology),
        ),
        {
          internetNavigation: ['internetNavigation', 'navegação na internet'],
          softwareInstallation: [
            'softwareInstallation',
            'instalação de softwares',
          ],
          programmingAndLanguages: [
            'programmingAndLanguages',
            'programas e linguagens',
          ],
          spreadsheets: ['spreadsheets', 'planilhas'],
          operatingSystemSetup: [
            'operatingSystemSetup',
            'instalação de sistemas operacionais',
          ],
          textEditor: ['textEditor', 'editor de texto'],
          electronicsInstallation: [
            'electronicsInstallation',
            'instalação de eletrônicos',
          ],
          presentationEditing: ['presentationEditing', 'apresentações'],
          videoEditing: ['videoEditing', 'edição de vídeo'],
          drawingApps: ['drawingApps', 'aplicativos de desenho'],
          prototypingPlatform: [
            'prototypingPlatform',
            'plataforma de prototipação',
          ],
        },
        'technologiesTheyMaster',
        'Tecnologia que domina',
      ),
      ...countFields(
        answers.flatMap((data) =>
          data.studentAssetData.map((item) => item.asset),
        ),
        {
          car: ['car', 'carro'],
          motorcycle: ['motorcycle', 'moto'],
          virtualAssistant: ['virtualAssistant', 'assistente virtual'],
          payTv: ['payTv', 'TV por assinatura'],
          smartTv: ['smartTv', 'smart TV'],
          printer: ['printer', 'impressora'],
          internet: ['internet', 'internet'],
          tablet: ['tablet', 'tablet'],
          desktopComputer: ['desktopComputer', 'computador de mesa'],
          laptop: ['laptop', 'notebook'],
          smartphone: ['smartphone', 'smartphone'],
        },
        'assets',
        'Bem que possui',
      ),
      ...(
        [
          ['high', 'highAffinityBySubject', 'Afinidade alta'],
          ['low', 'lowAffinityBySubject', 'Afinidade baixa'],
        ] as const
      ).flatMap(([level, group, label]) =>
        countFields(
          affinities
            .filter(({ affinityLevel }) => affinityLevel === level)
            .map(({ discipline }) => discipline),
          DISCIPLINES,
          group,
          label,
        ),
      ),
    ];
  }
}
