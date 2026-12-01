import path from "node:path";
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig(async () => {
  // Migration thật của repo, áp lên D1 cục bộ trước mỗi tệp test (test/apply-migrations.ts).
  const migrations = await readD1Migrations(
    path.join(import.meta.dirname, "../../packages/db/migrations"),
  );
  return {
    plugins: [
      cloudflareTest({
        // Không bao giờ gọi tài nguyên Cloudflare thật trong test.
        remoteBindings: false,
        wrangler: { configPath: "./wrangler.jsonc" },
        // Test gọi bằng https://example.invalid: tắt chuyển về tên miền chính (D-113).
        // Test giữ cấu hình trước khi ra mắt; từng test bật biến khi cần (D-114).
        miniflare: {
          bindings: {
            TEST_MIGRATIONS: migrations,
            CANONICAL_ORIGIN: "",
            INDEXABLE: "false",
            TURNSTILE_SITE_KEY: "",
            CONTACT_EMAIL: "",
            GTM_ID: "",
            JOBS_ENABLED: "",
            JOBS_IN_MENU: "",
            ADSENSE_CLIENT: "",
            INSIGHTS_ENABLED: "",
            OCCUPATION_ROUTES: "",
            NAV_V2: "",
          },
        },
      }),
    ],
    test: { setupFiles: ["./test/apply-migrations.ts"] },
  };
});
