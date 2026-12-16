import fs from 'fs';
import path from 'path';

export interface RunRecord {
  runId: string;
  startTime: string;
  endTime?: string;
  status: 'running' | 'completed' | 'failed' | 'recovered';
  tasksInvestigated: number;
  tasksFixed: number;
  tasksFailed: number;
  pullRequestsCreated: string[];
  events: Array<{ timestamp: string; level: string; message: string; data?: any }>;
}

export class PersistenceManager {
  private runsDir: string;
  private currentRunId: string;
  private record: RunRecord;

  constructor(baseDir = 'runs') {
    this.runsDir = path.resolve(baseDir);
    if (!fs.existsSync(this.runsDir)) {
      fs.mkdirSync(this.runsDir, { recursive: true });
    }
    this.currentRunId = `run-${new Date().toISOString().replace(/[:.]/g, '-')}`;
    this.record = {
      runId: this.currentRunId,
      startTime: new Date().toISOString(),
      status: 'running',
      tasksInvestigated: 0,
      tasksFixed: 0,
      tasksFailed: 0,
      pullRequestsCreated: [],
      events: []
    };
    this.saveState();
  }

  public logEvent(level: string, message: string, data?: any) {
    const event = {
      timestamp: new Date().toISOString(),
      level,
      message,
      data
    };
    this.record.events.push(event);
    console.log(`[${event.timestamp}] [${level.toUpperCase()}] ${message}`, data ? data : '');
    this.saveState();
  }

  public updateStats(partial: Partial<RunRecord>) {
    Object.assign(this.record, partial);
    this.saveState();
  }

  public saveState() {
    const filePath = path.join(this.runsDir, `${this.currentRunId}.json`);
    fs.writeFileSync(filePath, JSON.stringify(this.record, null, 2), 'utf-8');
    // Also save latest pointer
    fs.writeFileSync(path.join(this.runsDir, 'latest.json'), JSON.stringify(this.record, null, 2), 'utf-8');
  }

  public getRecord(): RunRecord {
    return this.record;
  }

  public finishRun(status: 'completed' | 'failed') {
    this.record.status = status;
    this.record.endTime = new Date().toISOString();
    this.saveState();
  }
}
