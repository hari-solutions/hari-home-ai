/**
 * Development-only seed entry point.
 * Phase 0 intentionally contains no mock production data.
 */
async function main(): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to run development seed script in production.");
  }
  console.log("Hari Home AI seed scaffold ready (no records inserted in Phase 0).");
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});

