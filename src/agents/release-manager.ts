import { GitHubIntegration } from '../integrations/github.js';
import { InvestigationReport } from './investigator.js';
import { VerificationResult } from './quality-guardian.js';
import { PersistenceManager } from '../persistence/state.js';

export class ReleaseManagerAgent {
  private github: GitHubIntegration;
  private persistence: PersistenceManager;

  constructor(github: GitHubIntegration, persistence: PersistenceManager) {
    this.github = github;
    this.persistence = persistence;
  }

  public async createPullRequest(report: InvestigationReport, verification: VerificationResult, branchName: string): Promise<string | null> {
    if (!verification.passed) {
      this.persistence.logEvent('warn', `ReleaseManagerAgent: Refusing to create PR for unverified change in task ${report.taskId}`);
      return null;
    }

    const title = `fix(nightwatch): autonomous resolution of ${report.taskId}`;
    const body = `## Overview
NIGHTWATCH autonomous SRE system investigated and resolved issue **${report.taskId}**.

### Investigation
- **Root Cause:** ${report.rootCause}
- **Risk Level:** ${report.riskLevel}

### Verification Evidence
- **Automated Tests:** Passed
- **Type Check / Build:** Passed
- **SonarQube Quality Gate:** \`${verification.qualityGate.status}\`

*Generated autonomously by NIGHTWATCH overnight engineering system.*`;

    const idempotencyKey = `pr-${report.taskId}-${branchName}`;

    this.persistence.logEvent('info', `ReleaseManagerAgent: Preparing pull request for ${report.taskId} with idempotency key ${idempotencyKey}...`);

    const prResult = await this.github.createPullRequest({
      title,
      body,
      headBranch: branchName,
      baseBranch: 'main',
      idempotencyKey
    });

    if (prResult.success && prResult.prUrl) {
      this.persistence.logEvent('info', `ReleaseManagerAgent: Pull request successfully created: ${prResult.prUrl}`);
      const record = this.persistence.getRecord();
      record.pullRequestsCreated.push(prResult.prUrl);
      this.persistence.updateStats({ pullRequestsCreated: record.pullRequestsCreated });
      return prResult.prUrl;
    }

    return null;
  }
}
