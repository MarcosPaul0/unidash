// Text extracted from the institution's incoming students report (PDF), in the
// layout read by StudentExtractorService: one "Ano:" block per ingress year,
// each student as matriculation, name, birth date, CPF, RG, city, landline,
// cell phone and e-mail, closed by "Total de Registros:".
export const INCOMING_STUDENTS_REPORT_2026 = `Relatório de Alunos
Ano: 2025
2025000009
Antigo Aluno
01/01/2000
111.111.111-11
MG1111111
Montes Claros
()
(38) 91111-1111
antigo@example.com
Total de Registros: 1
Ano: 2026
2026000001
Maria da Silva
01/02/2007
123.456.789-00
MG1234567
Salinas
(38) 3333-4444
(38) 99999-8888
maria@example.com
2026000002
João de Souza
Pereira
15/03/2006
987.654.321-00
MG7654321
Montes
Claros
()
(38) 98888-7777
joao@example.com
Total de Registros: 2
`;

export const INCOMING_STUDENTS_REPORT_WITHOUT_2026 = `Relatório de Alunos
Ano: 2025
2025000009
Antigo Aluno
01/01/2000
111.111.111-11
MG1111111
Montes Claros
()
(38) 91111-1111
antigo@example.com
Total de Registros: 1
`;

export const INCOMING_STUDENTS_REPORT_2026_EMPTY = `Relatório de Alunos
Ano: 2026
Nenhum aluno
Total de Registros: 0
`;
