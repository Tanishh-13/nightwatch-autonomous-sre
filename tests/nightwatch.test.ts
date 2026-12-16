import { describe, it, expect } from 'vitest';
import { loadConfig } from '../src/config.js';
import { PersistenceManager } from '../src/persistence/state.js';
import { GitHubIntegration } from '../src/integrations/github.js';
import { SonarQubeIntegration } from '../src/integrations/sonarqube.js';
import { TirionIntegration } from '../src/integrations/tirion.js';
import { InvestigatorAgent } from '../src/agents/investigator.js';
import { QualityGuardianAgent } from '../src/agents/quality-guardian.js';
import { ReleaseManagerAgent } from '../src/agents/release-manager.js';
import { MorningReporterAgent } from '../src/agents/morning-reporter.js';
import { OmegaNightwatchOrchestrator } from '../src/orchestration/workflow.js';

describe('NIGHTWATCH Production-Readiness & Omega Tests', () => {
  const config = loadConfig();

  it('should load Gemini configuration correctly with google:gemini-2.5-flash default', () => {
    expect(config).toBeDefined();
    expect(config.model).toBeDefined();
    expect(config.model).toContain('gemini-2.5-flash');
  });

  it('should initialize persistence and record durable checkpoints', () => {
    const persistence = new PersistenceManager('runs/test-runs');
    persistence.logEvent('info', 'Durable checkpoint test event');
    const record = persistence.getRecord();
    expect(record).toBeDefined();
    expect(record.status).toBe('running');
    expect(record.events.length).toBeGreaterThan(0);
  });

  it('should inspect affected source files with real evidence in Investigator Agent', async () => {
    const persistence = new PersistenceManager('runs/test-runs');
    const investigator = new InvestigatorAgent(persistence);

    const mockTask = {
      id: 'TEST-GEMINI-01',
      source: 'sonarqube' as const,
      title: 'Test issue',
      description: 'Test vulnerability',
      severity: 'MAJOR',
      filePath: 'package.json',
      lineNumber: 1
    };

    const report = await investigator.investigate(mockTask);
    expect(report.taskId).toBe('TEST-GEMINI-01');
    expect(report.rootCause).toContain('package.json');
    expect(report.affectedFiles).toContain('package.json');
  });

  it('should enforce verification gating in Release Manager (prevent PR on failure)', async () => {
    const github = new GitHubIntegration(config);
    const persistence = new PersistenceManager('runs/test-runs');
    const releaseManager = new ReleaseManagerAgent(github, persistence);

    const mockReport = {
      taskId: 'TEST-FAIL-01',
      rootCause: 'Bug',
      affectedFiles: ['src/index.ts'],
      riskLevel: 'HIGH' as const,
      actionablePlan: 'Fix bug'
    };

    const failedVerification = {
      passed: false,
      testPassed: false,
      lintPassed: true,
      qualityGate: { status: 'ERROR' as const, conditions: [] },
      output: 'Test failed'
    };

    const prUrl = await releaseManager.createPullRequest(mockReport, failedVerification, 'branch-fail');
    expect(prUrl).toBeNull();
  });

  it('should create idempotent PR when verification passes', async () => {
    const github = new GitHubIntegration(config);
    const persistence = new PersistenceManager('runs/test-runs');
    const releaseManager = new ReleaseManagerAgent(github, persistence);

    const mockReport = {
      taskId: 'TEST-PASS-01',
      rootCause: 'Bug fixed',
      affectedFiles: ['src/index.ts'],
      riskLevel: 'LOW' as const,
      actionablePlan: 'Fix bug'
    };

    const passedVerification = {
      passed: true,
      testPassed: true,
      lintPassed: true,
      qualityGate: { status: 'OK' as const, conditions: [] },
      output: 'All tests passed'
    };

    const prUrl1 = await releaseManager.createPullRequest(mockReport, passedVerification, 'branch-pass');
    const prUrl2 = await releaseManager.createPullRequest(mockReport, passedVerification, 'branch-pass');

    expect(prUrl1).toBeDefined();
    expect(prUrl2).toBe(prUrl1); // Idempotency check
  });

  it('should generate morning handover reports successfully', () => {
    const persistence = new PersistenceManager('runs/test-runs');
    const reporter = new MorningReporterAgent(persistence, 'runs/test-reports');
    const reports = reporter.generateMorningReport();

    expect(reports.jsonPath).toBeDefined();
    expect(reports.htmlPath).toBeDefined();
  });

  it('should initialize Omega app with application execution interface', () => {
    const orchestrator = new OmegaNightwatchOrchestrator(config);
    expect(orchestrator).toBeDefined();
  });
});
