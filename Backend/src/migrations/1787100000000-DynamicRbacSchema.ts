import { MigrationInterface, QueryRunner } from 'typeorm';
import {
  SYSTEM_ROLES,
  DEFAULT_ROLE_PERMISSION_KEYS,
  buildModulePermissionDefinitions,
} from '../role-permission/module-registry';

export class DynamicRbacSchema1787100000000 implements MigrationInterface {
  name = 'DynamicRbacSchema1787100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "token_version" integer NOT NULL DEFAULT 0`,
    );
    await queryRunner.query(
      `ALTER TABLE "roles" ADD COLUMN IF NOT EXISTS "is_system" boolean NOT NULL DEFAULT false`,
    );

    // Clean orphan/null rows before enforcing NOT NULL and foreign keys
    await queryRunner.query(
      `DELETE FROM "role_permissions" WHERE "role_id" IS NULL OR "permission_id" IS NULL`,
    );
    await queryRunner.query(
      `DELETE FROM "role_permissions" rp WHERE NOT EXISTS (SELECT 1 FROM "roles" r WHERE r."id" = rp."role_id") OR NOT EXISTS (SELECT 1 FROM "permissions" p WHERE p."id" = rp."permission_id")`,
    );

    await queryRunner.query(
      `ALTER TABLE "role_permissions" ALTER COLUMN "role_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "role_permissions" ALTER COLUMN "permission_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FK_role_permissions_role') THEN ALTER TABLE "role_permissions" ADD CONSTRAINT "FK_role_permissions_role" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE; END IF; END $$`,
    );
    await queryRunner.query(
      `DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FK_role_permissions_permission') THEN ALTER TABLE "role_permissions" ADD CONSTRAINT "FK_role_permissions_permission" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE; END IF; END $$`,
    );

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "user_roles" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "user_id" uuid NOT NULL,
        "role_id" uuid NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_user_roles_user_role" UNIQUE ("user_id", "role_id"),
        CONSTRAINT "PK_user_roles_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_user_roles_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_user_roles_role" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE
      )
    `);

    // Seed system roles idempotently
    for (const roleDef of SYSTEM_ROLES) {
      await queryRunner.query(
        `INSERT INTO "roles" ("name", "description", "is_system")
         VALUES ($1, $2, $3)
         ON CONFLICT ("name") DO UPDATE SET "is_system" = EXCLUDED."is_system"`,
        [roleDef.name, roleDef.description, roleDef.is_system],
      );
    }

    // Seed all ADMIN_MODULES permissions idempotently
    const permDefs = buildModulePermissionDefinitions();
    for (const p of permDefs) {
      await queryRunner.query(
        `INSERT INTO "permissions" ("key", "description")
         VALUES ($1, $2)
         ON CONFLICT ("key") DO NOTHING`,
        [p.key, p.description],
      );
    }

    // Grant all permissions to SUPER_ADMIN
    await queryRunner.query(`
      INSERT INTO "role_permissions" ("role_id", "permission_id")
      SELECT r."id", p."id"
      FROM "roles" r
      CROSS JOIN "permissions" p
      WHERE r."name" = 'SUPER_ADMIN'
      ON CONFLICT ("role_id", "permission_id") DO NOTHING
    `);

    // Grant defaults to non-SUPER_ADMIN system roles
    for (const [roleName, keys] of Object.entries(DEFAULT_ROLE_PERMISSION_KEYS)) {
      if (keys.length === 0) continue;
      await queryRunner.query(
        `INSERT INTO "role_permissions" ("role_id", "permission_id")
         SELECT r."id", p."id"
         FROM "roles" r
         JOIN "permissions" p ON p."key" = ANY($2::text[])
         WHERE r."name" = $1
         ON CONFLICT ("role_id", "permission_id") DO NOTHING`,
        [roleName, keys],
      );
    }

    // Backfill user_roles from existing users.role strings
    await queryRunner.query(`
      INSERT INTO "user_roles" ("user_id", "role_id")
      SELECT u."id", r."id"
      FROM "users" u
      JOIN "roles" r ON r."name" = CASE
        WHEN u."role" = 'DISTRIBUTOR' THEN 'DISTRIBUTOR_ADMIN'
        WHEN u."role" = 'MANUFACTURER' THEN 'MANUFACTURER_ADMIN'
        ELSE u."role"
      END
      ON CONFLICT ("user_id", "role_id") DO NOTHING
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "user_roles"`);
    await queryRunner.query(
      `ALTER TABLE "role_permissions" DROP CONSTRAINT IF EXISTS "FK_role_permissions_permission"`,
    );
    await queryRunner.query(
      `ALTER TABLE "role_permissions" DROP CONSTRAINT IF EXISTS "FK_role_permissions_role"`,
    );
    await queryRunner.query(
      `ALTER TABLE "role_permissions" ALTER COLUMN "permission_id" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "role_permissions" ALTER COLUMN "role_id" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "roles" DROP COLUMN IF EXISTS "is_system"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN IF EXISTS "token_version"`,
    );
  }
}
