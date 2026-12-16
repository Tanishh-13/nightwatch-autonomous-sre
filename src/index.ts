import { loadConfig } from './config.js';
import { NightwatchOrchestrator } from './orchestration/workflow.js';

async function main() {
  console.log(`
  ==================================================
  🦉 NIGHTWATCH: Autonomous Overnight SRE System
  WeMakeDevs Night Shift 2026 Submission
  ==================================================
  `);

  const config = loadConfig();
  console.log(`[NIGHTWATCH] Starting with repository: ${config.githubRepository}`);
  console.log(`[NIGHTWATCH] SonarQube Project: ${config.sonarQubeProjectKey}`);

  const orchestrator = new NightwatchOrchestrator(config);

  const mode = process.argv[2] || 'run';

  if (mode === 'daemon') {
    console.log(`[NIGHTWATCH] Running in daemon mode (polling every ${config.pollIntervalMinutes} minutes for ${config.runDurationHours} hours)...`);
    await orchestrator.runWorkflowCycle();

    const intervalMs = config.pollIntervalMinutes * 60 * 1000;
    const endTime = Date.now() + config.runDurationHours * 3600 * 1000;

    const timer = setInterval(async () => {
      if (Date.now() >= endTime) {
        console.log('[NIGHTWATCH] Autonomous run window completed.');
        clearInterval(timer);
        process.exit(0);
      }
      try {
        await orchestrator.runWorkflowCycle();
      } catch (err: any) {
        console.error('[NIGHTWATCH] Daemon cycle error:', err.message);
      }
    }, intervalMs);
  } else {
    // Single run mode
    await orchestrator.runWorkflowCycle();
    console.log('[NIGHTWATCH] Single execution cycle finished.');
  }
}

main().catch(err => {
  console.error('[NIGHTWATCH] Fatal error:', err);
  process.exit(1);
});
