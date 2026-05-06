export async function register() {
  console.log(
    "🚀 Instrumentation register() called at:",
    new Date().toISOString()
  );
  console.log("🔍 NEXT_RUNTIME:", process.env.NEXT_RUNTIME);

  if (process.env.NEXT_RUNTIME === "nodejs") {
    console.log("✅ Node.js runtime detected, starting cron jobs...");
    // Dynamic imports use karein to avoid Edge Runtime errors
    const {
      startCronJob,
      startTikTokEngagementCronJob,
      startInstagramEngagementCronJob,
      startYouTubeEngagementCronJob,
    } = await import("./lib/cron");

    console.log("📝 Starting cron jobs...");
    startCronJob();
    //logContentManagementData();
    startTikTokEngagementCronJob(); // TikTok engagement cron job (har 1 minute)
    startInstagramEngagementCronJob(); // Instagram engagement cron job (har 1 minute)
    startYouTubeEngagementCronJob(); // YouTube engagement cron job (har 1 minute)
    console.log("✅ All cron jobs started successfully");
  } else {
    console.log("⚠️ Not Node.js runtime, skipping cron job initialization");
  }
}
