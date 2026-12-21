import {
  INCOMING_STUDENTS_REPORT_2026,
  INCOMING_STUDENTS_REPORT_2026_EMPTY,
  INCOMING_STUDENTS_REPORT_WITHOUT_2026,
} from 'test/fixtures/incoming-students-report';
import { StudentExtractorService } from './student-extractor.service';

let sut: StudentExtractorService;

function extract(text: string, year: number) {
  const yearBlock = sut.extractYearBlock(text, year);
  const normalizedYearBlock = sut.normalizeYearBlock(yearBlock);

  return sut.extractStudentsFromNormalizedYearBlock(normalizedYearBlock, year);
}

describe('Student Extractor Service', () => {
  beforeEach(() => {
    sut = new StudentExtractorService();
  });

  it('COV-09 should extract only the block of the requested year, without its total line', () => {
    const yearBlock = sut.extractYearBlock(INCOMING_STUDENTS_REPORT_2026, 2026);

    expect(yearBlock.startsWith('Ano: 2026\n2026000001\n')).toBe(true);
    expect(yearBlock).toContain('joao@example.com');
    expect(yearBlock).not.toContain('2025000009');
    expect(yearBlock).not.toContain('Total de Registros');
  });

  it('COV-09 should return every student of the year with all the report fields', () => {
    expect(extract(INCOMING_STUDENTS_REPORT_2026, 2026)).toEqual([
      {
        matriculation: '2026000001',
        name: 'Maria da Silva',
        dateOfBirth: '01/02/2007',
        cpf: '123.456.789-00',
        rg: 'MG1234567',
        city: 'Salinas',
        landlinePhone: '(38) 3333-4444',
        cellPhone: '(38) 99999-8888',
        email: 'maria@example.com',
      },
      {
        matriculation: '2026000002',
        name: 'João de Souza Pereira',
        dateOfBirth: '15/03/2006',
        cpf: '987.654.321-00',
        rg: 'MG7654321',
        city: 'Montes Claros',
        landlinePhone: '',
        cellPhone: '(38) 98888-7777',
        email: 'joao@example.com',
      },
    ]);
  });

  it('COV-09 should return the students of an earlier year block when that year is requested', () => {
    expect(extract(INCOMING_STUDENTS_REPORT_2026, 2025)).toEqual([
      {
        matriculation: '2025000009',
        name: 'Antigo Aluno',
        dateOfBirth: '01/01/2000',
        cpf: '111.111.111-11',
        rg: 'MG1111111',
        city: 'Montes Claros',
        landlinePhone: '',
        cellPhone: '(38) 91111-1111',
        email: 'antigo@example.com',
      },
    ]);
  });

  it('COV-09 should split a matriculation, name and birth date that come in the same line', () => {
    const text = `Ano: 2026
2026000001Maria da Silva01/02/2007
123.456.789-00
MG1234567
Salinas
(38) 3333-4444
(38) 99999-8888
maria@example.com
Total de Registros: 1
`;

    expect(extract(text, 2026)).toEqual([
      {
        matriculation: '2026000001',
        name: 'Maria da Silva',
        dateOfBirth: '01/02/2007',
        cpf: '123.456.789-00',
        rg: 'MG1234567',
        city: 'Salinas',
        landlinePhone: '(38) 3333-4444',
        cellPhone: '(38) 99999-8888',
        email: 'maria@example.com',
      },
    ]);
  });

  it('COV-09 should read the e-mail from the cell phone line when the e-mail takes its place', () => {
    const text = `Ano: 2026
2026000005
Caio Nunes
05/05/2007
555.666.777-88
MG5556667
Salinas
(38) 3333-2222
caio@example.com
Total de Registros: 1
`;

    expect(extract(text, 2026)).toEqual([
      expect.objectContaining({
        matriculation: '2026000005',
        landlinePhone: '(38) 3333-2222',
        cellPhone: '',
        email: 'caio@example.com',
      }),
    ]);
  });

  it('COV-10 should return an empty block when the report has no block for the year', () => {
    expect(
      sut.extractYearBlock(INCOMING_STUDENTS_REPORT_WITHOUT_2026, 2026),
    ).toBe('');
  });

  it('COV-10 should return no students when the year block has no matriculation of that year', () => {
    expect(extract(INCOMING_STUDENTS_REPORT_2026_EMPTY, 2026)).toEqual([]);
  });

  it('COV-10 should return no students for a text outside the report layout', () => {
    expect(extract('qualquer texto sem o layout do relatório', 2026)).toEqual(
      [],
    );
  });

  it('COV-10 should keep a student cut off at the end of the block with only the fields present', () => {
    const text = `Ano: 2026
2026000006
Davi Rocha
Total de Registros: 1
`;

    expect(extract(text, 2026)).toEqual([
      {
        matriculation: '2026000006',
        name: 'Davi Rocha',
        dateOfBirth: '',
        cpf: '',
        rg: '',
        city: '',
        landlinePhone: '',
        cellPhone: '',
        email: '',
      },
    ]);
  });

  it('COV-16 should return the e-mail of a student without cell phone', () => {
    const text = `Ano: 2026
2026000003
Ana Lima
10/10/2007
222.333.444-55
MG2223334
Salinas
(38) 3333-1111
()
ana@example.com
Total de Registros: 1
`;

    expect(extract(text, 2026)).toEqual([
      expect.objectContaining({
        matriculation: '2026000003',
        landlinePhone: '(38) 3333-1111',
        cellPhone: '',
        email: 'ana@example.com',
      }),
    ]);
  });

  it('COV-16 should return the e-mail of a student without any phone and keep reading the next student', () => {
    const text = `Ano: 2026
2026000004
Bia Reis
10/10/2007
222.333.444-56
MG2223335
Salinas
()
()
bia@example.com
2026000005
Caio Nunes
05/05/2007
555.666.777-88
MG5556667
Salinas
(38) 3333-2222
(38) 97777-6666
caio@example.com
Total de Registros: 2
`;

    expect(
      extract(text, 2026).map(({ matriculation, landlinePhone, cellPhone, email }) => ({
        matriculation,
        landlinePhone,
        cellPhone,
        email,
      }))
    ).toEqual([
      {
        matriculation: '2026000004',
        landlinePhone: '',
        cellPhone: '',
        email: 'bia@example.com',
      },
      {
        matriculation: '2026000005',
        landlinePhone: '(38) 3333-2222',
        cellPhone: '(38) 97777-6666',
        email: 'caio@example.com',
      },
    ]);
  });
});
