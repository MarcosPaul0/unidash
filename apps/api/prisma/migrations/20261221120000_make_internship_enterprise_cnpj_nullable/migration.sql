-- AlterTable
ALTER TABLE "courseInternshipData" ALTER COLUMN "enterpriseCnpj" DROP NOT NULL;

-- Todos os CNPJs cadastrados até aqui são fictícios.
UPDATE "courseInternshipData" SET "enterpriseCnpj" = NULL;
