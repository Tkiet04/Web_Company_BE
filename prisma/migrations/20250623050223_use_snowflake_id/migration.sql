/*
  Warnings:

  - The primary key for the `identity.users` table will be changed. If it partially fails, the table could be left without primary key constraint.

*/
-- AlterTable
ALTER TABLE "identity.users" DROP CONSTRAINT "identity.users_pkey",
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE BIGINT,
ADD CONSTRAINT "identity.users_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "identity.users_id_seq";
