import { UniqueEntityId } from '@/core/entities/unique-entity-id';
import { NotAllowedError } from '@/core/errors/errors/not-allowed-error';
import { AuthorizationService } from '@/infra/authorization/authorization.service';
import { InMemoryTeacherCoursesRepository } from 'test/repositories/in-memory-teacher-courses-repository';
import { InMemoryStudentsRepository } from 'test/repositories/in-memory-students-repository';
import { InMemoryCitiesRepository } from 'test/repositories/in-memory-cities-repository';
import { InMemoryStudentIncomingDataRepository } from 'test/repositories/in-memory-student-incoming-data-repository';
import { InMemoryStudentAffinityByDisciplineDataRepository } from 'test/repositories/in-memory-student-affinity-by-discipline-data-repository';
import { InMemoryStudentAssetDataRepository } from 'test/repositories/in-memory-student-asset-data-repository';
import { InMemoryStudentCourseChoiceReasonDataRepository } from 'test/repositories/in-memory-student-course-choice-reason-data-repository';
import { InMemoryStudentHobbyOrHabitDataRepository } from 'test/repositories/in-memory-student-hobby-or-habit-data-repository';
import { InMemoryStudentTechnologyDataRepository } from 'test/repositories/in-memory-student-technology-data-repository';
import { InMemoryStudentUniversityChoiceReasonDataRepository } from 'test/repositories/in-memory-student-university-choice-reason-data-repository';
import { makeAdmin } from 'test/factories/make-admin';
import { makeCity } from 'test/factories/make-city';
import { makeStudent } from 'test/factories/make-student';
import { makeSessionUser } from 'test/factories/make-session-user';
import { makeStudentIncomingData } from 'test/factories/make-student-incoming-data';
import { CityNotFoundError } from '../errors/city-not-found-error';
import { StudentIncomingDataAlreadyExistsError } from '../errors/student-incoming-data-already-exists-error';
import { RegisterStudentIncomingDataUseCase } from './register-student-incoming-data';

let inMemoryCitiesRepository: InMemoryCitiesRepository;
let inMemoryStudentIncomingDataRepository: InMemoryStudentIncomingDataRepository;
let affinityRepository: InMemoryStudentAffinityByDisciplineDataRepository;
let assetRepository: InMemoryStudentAssetDataRepository;
let courseChoiceReasonRepository: InMemoryStudentCourseChoiceReasonDataRepository;
let hobbyOrHabitRepository: InMemoryStudentHobbyOrHabitDataRepository;
let technologyRepository: InMemoryStudentTechnologyDataRepository;
let universityChoiceReasonRepository: InMemoryStudentUniversityChoiceReasonDataRepository;
let sut: RegisterStudentIncomingDataUseCase;

const request = {
  year: 2025,
  semester: 'first' as const,
  workExpectation: 'employmentContract' as const,
  currentEducation: 'technicalInField' as const,
  englishProficiencyLevel: 'intermediate' as const,
  cityId: 'city-1',
  nocturnalPreference: true,
  knowRelatedCourseDifference: false,
  readPedagogicalProject: true,
  affinityByDisciplines: [
    { affinityLevel: 'low' as const, discipline: 'history' as const },
    { affinityLevel: 'medium' as const, discipline: 'geography' as const },
  ],
  assets: ['car' as const],
  courseChoiceReasons: ['hobbyRelation' as const],
  hobbyOrHabits: ['videoGames' as const, 'physicalActivity' as const],
  technologies: ['internetNavigation' as const],
  universityChoiceReasons: ['reputation' as const],
};

describe('Register Student Incoming Data', () => {
  beforeEach(() => {
    inMemoryCitiesRepository = new InMemoryCitiesRepository();
    inMemoryStudentIncomingDataRepository =
      new InMemoryStudentIncomingDataRepository(
        new InMemoryStudentsRepository(),
      );
    affinityRepository = new InMemoryStudentAffinityByDisciplineDataRepository();
    assetRepository = new InMemoryStudentAssetDataRepository();
    courseChoiceReasonRepository =
      new InMemoryStudentCourseChoiceReasonDataRepository();
    hobbyOrHabitRepository = new InMemoryStudentHobbyOrHabitDataRepository();
    technologyRepository = new InMemoryStudentTechnologyDataRepository();
    universityChoiceReasonRepository =
      new InMemoryStudentUniversityChoiceReasonDataRepository();

    sut = new RegisterStudentIncomingDataUseCase(
      inMemoryCitiesRepository,
      inMemoryStudentIncomingDataRepository,
      affinityRepository,
      assetRepository,
      courseChoiceReasonRepository,
      hobbyOrHabitRepository,
      technologyRepository,
      universityChoiceReasonRepository,
      new AuthorizationService(new InMemoryTeacherCoursesRepository()),
    );

    inMemoryCitiesRepository.cities.push(
      makeCity({}, new UniqueEntityId('city-1')),
    );
  });

  it('COV-07 should store the incoming data of the session student with all its answers', async () => {
    const student = makeStudent({ type: 'incomingStudent' });

    const result = await sut.execute({
      studentIncomingData: request,
      sessionUser: makeSessionUser(student),
    });

    expect(result.isRight()).toBe(true);

    const [stored] = inMemoryStudentIncomingDataRepository.items;
    expect(result.value).toEqual({ studentIncomingData: stored });
    expect(stored).toMatchObject({
      studentId: student.id.toString(),
      year: 2025,
      semester: 'first',
      workExpectation: 'employmentContract',
      currentEducation: 'technicalInField',
      englishProficiencyLevel: 'intermediate',
      cityId: 'city-1',
      nocturnalPreference: true,
      knowRelatedCourseDifference: false,
      readPedagogicalProject: true,
    });

    const storedId = stored.id.toString();
    expect(
      affinityRepository.items.map((item) => ({
        id: item.studentIncomingDataId,
        affinityLevel: item.affinityLevel,
        discipline: item.discipline,
      })),
    ).toEqual([
      { id: storedId, affinityLevel: 'low', discipline: 'history' },
      { id: storedId, affinityLevel: 'medium', discipline: 'geography' },
    ]);
    expect(assetRepository.items.map((item) => item.asset)).toEqual(['car']);
    expect(
      courseChoiceReasonRepository.items.map((item) => item.choiceReason),
    ).toEqual(['hobbyRelation']);
    expect(hobbyOrHabitRepository.items.map((item) => item.hobbyOrHabit)).toEqual(
      ['videoGames', 'physicalActivity'],
    );
    expect(technologyRepository.items.map((item) => item.technology)).toEqual([
      'internetNavigation',
    ]);
    expect(
      universityChoiceReasonRepository.items.map((item) => item.choiceReason),
    ).toEqual(['reputation']);
    expect(
      [
        ...assetRepository.items,
        ...courseChoiceReasonRepository.items,
        ...hobbyOrHabitRepository.items,
        ...technologyRepository.items,
        ...universityChoiceReasonRepository.items,
      ].every((item) => item.studentIncomingDataId === storedId),
    ).toBe(true);
  });

  it('COV-06 should return CityNotFoundError and store nothing when the city does not exist', async () => {
    const result = await sut.execute({
      studentIncomingData: { ...request, cityId: 'non-existent-city' },
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(CityNotFoundError);
    expect(inMemoryStudentIncomingDataRepository.items).toHaveLength(0);
    expect(assetRepository.items).toHaveLength(0);
  });

  it('COV-06 should return StudentIncomingDataAlreadyExistsError when the student already answered', async () => {
    const student = makeStudent();
    const existing = makeStudentIncomingData({
      studentId: student.id.toString(),
    });
    inMemoryStudentIncomingDataRepository.items.push(existing);

    const result = await sut.execute({
      studentIncomingData: request,
      sessionUser: makeSessionUser(student),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(StudentIncomingDataAlreadyExistsError);
    expect(inMemoryStudentIncomingDataRepository.items).toEqual([existing]);
    expect(assetRepository.items).toHaveLength(0);
  });

  it('COV-08 should return NotAllowedError and store nothing when the session user is not a student', async () => {
    const result = await sut.execute({
      studentIncomingData: request,
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(inMemoryStudentIncomingDataRepository.items).toHaveLength(0);
  });
});
