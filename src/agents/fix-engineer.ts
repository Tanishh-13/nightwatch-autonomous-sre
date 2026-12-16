import { TirionIntegration, TirionInvocationResult } from '../integrations/tirion.js';
import { GitHubIntegration } from '../integrations/github.js';
import { InvestigationReport } from './investigator.js';
import { PersistenceManager } from '../persistence/state.js';

export class FixEngineerAgent {
  private tirion: TirionIntegration;
  private github: GitHubIntegration;
  private persistence: PersistenceManager;

  constructor(tirion: TirionIntegration, github: GitHubIntegration, persistence: PersistenceManager) {
    this.tirion = tirion;
    this.github = github;
    this.persistence = persistence;
  }

  public async executeFix(report: InvestigationReport): Promise<{ success: boolean; branchName: string; result: TirionInvocationResult }> {
    const branchName = `nightwatch/fix-${report.taskId.toLowerCase()}-${Date.now()}`;
    this.persistence.logEvent('info', `FixEngineerAgent: Creating isolated branch ${branchName}...`);
    
    await this.github.createBranch(branchName);

    this.persistence.logEvent('info', `FixEngineerAgent: Delegating fix to Tirion for task ${report.taskId}...`);
    const prompt = `Actionable Plan: ${report.actionablePlan}\nRoot Cause: ${report.rootCause}`;
    
    const tirionResult = await this.tirion.invokeTirion(prompt, report.affectedFiles);

    if (tirionResult.success) {
      this.persistence.logEvent('info', `FixEngineerAgent: Tirion completed code modifications successfully.`);
      await this.github.commitChanges(branchName, `fix(nightwatch): resolve ${report.taskId} via Tirion`, report.affectedFiles);
      this.persistence.updateStats({ tasksFixed: this.persistence.getRecord().tasksFixed + 1 });
    } else {
      this.persistence.logEvent('error', `FixEngineerAgent: Tirion execution failed for task ${report.taskId}`);
      this.persistence.updateStats({ tasksFailed: this.persistence.getRecord().tasksFailed + 1 });
    }

    return {
      success: tirionResult.success,
      branchName,
      result: tirionResult
    };
  }
}
