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
import { makeCity } from 'test/factories/make-city';
import { makeStudent } from 'test/factories/make-student';
import { makeStudentIncomingData } from 'test/factories/make-student-incoming-data';
import { CityNotFoundError } from '../errors/city-not-found-error';
import { StudentIncomingDataAlreadyExistsError } from '../errors/student-incoming-data-already-exists-error';
import { RegisterStudentIncomingDataFromEmailUseCase } from './register-student-incoming-data-from-email';
import { RegisterStudentIncomingDataTokenExpiredError } from '../errors/register-student-incoming-data-token-expired-error';
import { RegisterStudentIncomingDataToken } from '@/domain/entities/register-student-incoming-data-token';
import { InMemoryRegisterStudentIncomingDataTokensRepository } from 'test/repositories/in-memory-register-student-incoming-data-tokens-repository';
import { Student } from '@/domain/entities/student';
import { User } from '@/domain/entities/user';

let inMemoryCitiesRepository: InMemoryCitiesRepository;
let inMemoryStudentIncomingDataRepository: InMemoryStudentIncomingDataRepository;
let affinityRepository: InMemoryStudentAffinityByDisciplineDataRepository;
let assetRepository: InMemoryStudentAssetDataRepository;
let courseChoiceReasonRepository: InMemoryStudentCourseChoiceReasonDataRepository;
let hobbyOrHabitRepository: InMemoryStudentHobbyOrHabitDataRepository;
let technologyRepository: InMemoryStudentTechnologyDataRepository;
let universityChoiceReasonRepository: InMemoryStudentUniversityChoiceReasonDataRepository;
let inMemoryStudentsRepository: InMemoryStudentsRepository;
let inMemoryTokensRepository: InMemoryRegisterStudentIncomingDataTokensRepository;
let sut: RegisterStudentIncomingDataFromEmailUseCase;

const request = {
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

describe('Register Student Incoming Data From Email', () => {
  beforeEach(() => {
    inMemoryCitiesRepository = new InMemoryCitiesRepository();
    inMemoryStudentsRepository = new InMemoryStudentsRepository();
    inMemoryTokensRepository =
      new InMemoryRegisterStudentIncomingDataTokensRepository();
    inMemoryStudentIncomingDataRepository =
      new InMemoryStudentIncomingDataRepository(inMemoryStudentsRepository);
    affinityRepository = new InMemoryStudentAffinityByDisciplineDataRepository();
    assetRepository = new InMemoryStudentAssetDataRepository();
    courseChoiceReasonRepository =
      new InMemoryStudentCourseChoiceReasonDataRepository();
    hobbyOrHabitRepository = new InMemoryStudentHobbyOrHabitDataRepository();
    technologyRepository = new InMemoryStudentTechnologyDataRepository();
    universityChoiceReasonRepository =
      new InMemoryStudentUniversityChoiceReasonDataRepository();

    sut = new RegisterStudentIncomingDataFromEmailUseCase(
      inMemoryTokensRepository,
      inMemoryStudentsRepository,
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

  function addToken(user: User, expiresAt = new Date(Date.now() + 86400000)) {
    inMemoryTokensRepository.items.push(
      RegisterStudentIncomingDataToken.create({
        userId: user.id,
        token: 'incoming-token',
        expiresAt,
      }),
    );
  }

  function addIncomingStudent(): Student {
    const student = makeStudent({ type: 'incomingStudent' });
    inMemoryStudentsRepository.items.push(student);
    addToken(student);

    return student;
  }

  it('COV-07 should store the incoming data of the token student for the current period', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 8, 15));

    const student = addIncomingStudent();

    const result = await sut.execute({
      studentIncomingData: request,
      incomingStudentToken: 'incoming-token',
    });

    vi.useRealTimers();

    expect(result.isRight()).toBe(true);

    const [stored] = inMemoryStudentIncomingDataRepository.items;
    expect(result.value).toEqual({ studentIncomingData: stored });
    expect(stored).toMatchObject({
      studentId: student.id.toString(),
      year: 2026,
      semester: 'second',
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
  });

  it('COV-07 should store the first semester for an answer sent in the first half of the year', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 2, 10));

    addIncomingStudent();

    const result = await sut.execute({
      studentIncomingData: request,
      incomingStudentToken: 'incoming-token',
    });

    vi.useRealTimers();

    expect(result.isRight()).toBe(true);
    expect(inMemoryStudentIncomingDataRepository.items[0]).toMatchObject({
      year: 2026,
      semester: 'first',
    });
  });

  it('COV-06 should return NotAllowedError when the token does not exist', async () => {
    addIncomingStudent();

    const result = await sut.execute({
      studentIncomingData: request,
      incomingStudentToken: 'unknown-token',
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(inMemoryStudentIncomingDataRepository.items).toHaveLength(0);
  });

  it('COV-06 should return RegisterStudentIncomingDataTokenExpiredError when the token expired', async () => {
    const student = makeStudent({ type: 'incomingStudent' });
    inMemoryStudentsRepository.items.push(student);
    addToken(student, new Date(Date.now() - 1000));

    const result = await sut.execute({
      studentIncomingData: request,
      incomingStudentToken: 'incoming-token',
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(
      RegisterStudentIncomingDataTokenExpiredError,
    );
    expect(inMemoryStudentIncomingDataRepository.items).toHaveLength(0);
  });

  it('COV-06 should return NotAllowedError when the token student does not exist', async () => {
    addToken(makeStudent());

    const result = await sut.execute({
      studentIncomingData: request,
      incomingStudentToken: 'incoming-token',
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(inMemoryStudentIncomingDataRepository.items).toHaveLength(0);
  });

  it('COV-06 should return CityNotFoundError and store nothing when the city does not exist', async () => {
    addIncomingStudent();

    const result = await sut.execute({
      studentIncomingData: { ...request, cityId: 'non-existent-city' },
      incomingStudentToken: 'incoming-token',
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(CityNotFoundError);
    expect(inMemoryStudentIncomingDataRepository.items).toHaveLength(0);
    expect(assetRepository.items).toHaveLength(0);
  });

  it('COV-06 should return StudentIncomingDataAlreadyExistsError when the student already answered', async () => {
    const student = addIncomingStudent();
    const existing = makeStudentIncomingData({
      studentId: student.id.toString(),
    });
    inMemoryStudentIncomingDataRepository.items.push(existing);

    const result = await sut.execute({
      studentIncomingData: request,
      incomingStudentToken: 'incoming-token',
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(StudentIncomingDataAlreadyExistsError);
    expect(inMemoryStudentIncomingDataRepository.items).toEqual([existing]);
  });
});
