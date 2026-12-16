import { GitHubIntegration } from '../integrations/github.js';
import { SonarQubeIntegration, SonarIssue } from '../integrations/sonarqube.js';
import { PersistenceManager } from '../persistence/state.js';

export interface InvestigationTask {
  id: string;
  source: 'sonarqube' | 'github_actions';
  title: string;
  description: string;
  severity: string;
  filePath: string;
  lineNumber: number;
}

export class SentinelAgent {
  private github: GitHubIntegration;
  private sonar: SonarQubeIntegration;
  private persistence: PersistenceManager;
  private investigatedIssues = new Set<string>();

  constructor(github: GitHubIntegration, sonar: SonarQubeIntegration, persistence: PersistenceManager) {
    this.github = github;
    this.sonar = sonar;
    this.persistence = persistence;
  }

  public async scanAndDetect(): Promise<InvestigationTask[]> {
    this.persistence.logEvent('info', 'SentinelAgent: Starting repository and SonarQube scan...');
    const tasks: InvestigationTask[] = [];

    // 1. Fetch SonarQube issues
    const sonarIssues = await this.sonar.getProjectIssues();
    for (const issue of sonarIssues) {
      if (this.investigatedIssues.has(issue.key)) {
        continue; // Avoid duplicate investigations
      }
      this.investigatedIssues.add(issue.key);

      tasks.push({
        id: issue.key,
        source: 'sonarqube',
        title: `SonarQube [${issue.rule}]: ${issue.message}`,
        description: `Found issue with severity ${issue.severity} at line ${issue.line}.`,
        severity: issue.severity,
        filePath: issue.component.includes(':') ? issue.component.split(':')[1] : issue.component,
        lineNumber: issue.line
      });
    }

    // 2. Fetch GitHub Actions failures
    const wfFailures = await this.github.getWorkflowFailures();
    // (If any workflow failures, add tasks)

    this.persistence.logEvent('info', `SentinelAgent: Detected ${tasks.length} new unresolved issues.`);
    this.persistence.updateStats({ tasksInvestigated: tasks.length });
    return tasks;
  }
}
