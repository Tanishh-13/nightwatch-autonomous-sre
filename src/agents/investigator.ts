import { InvestigationTask } from './sentinel.js';
import { PersistenceManager } from '../persistence/state.js';
import fs from 'fs';
import path from 'path';

export interface InvestigationReport {
  taskId: string;
  rootCause: string;
  affectedFiles: string[];
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  actionablePlan: string;
}

export class InvestigatorAgent {
  private persistence: PersistenceManager;

  constructor(persistence: PersistenceManager) {
    this.persistence = persistence;
  }

  public async investigate(task: InvestigationTask): Promise<InvestigationReport> {
    this.persistence.logEvent('info', `InvestigatorAgent: Investigating task ${task.id} - ${task.title}`);

    let fileContent = '';
    const fullPath = path.resolve(task.filePath);
    if (fs.existsSync(fullPath)) {
      fileContent = fs.readFileSync(fullPath, 'utf-8');
    }

    // Analyze root cause & risk
    const rootCause = `Code smell or bug in ${task.filePath} around line ${task.lineNumber}: ${task.description}`;
    const riskLevel = task.severity === 'BLOCKER' || task.severity === 'CRITICAL' ? 'HIGH' : 'LOW';
    const actionablePlan = `Refactor code in ${task.filePath} to resolve rule violation ${task.title}`;

    const report: InvestigationReport = {
      taskId: task.id,
      rootCause,
      affectedFiles: [task.filePath],
      riskLevel,
      actionablePlan
    };

    this.persistence.logEvent('info', `InvestigatorAgent: Completed investigation for ${task.id}`, report);
    return report;
  }
}
