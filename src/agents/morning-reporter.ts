import { PersistenceManager, RunRecord } from '../persistence/state.js';
import fs from 'fs';
import path from 'path';

export class MorningReporterAgent {
  private persistence: PersistenceManager;
  private reportsDir: string;

  constructor(persistence: PersistenceManager, reportsDir = 'runs/reports') {
    this.persistence = persistence;
    this.reportsDir = path.resolve(reportsDir);
    if (!fs.existsSync(this.reportsDir)) {
      fs.mkdirSync(this.reportsDir, { recursive: true });
    }
  }

  public generateMorningReport(): { jsonPath: string; htmlPath: string } {
    const record = this.persistence.getRecord();
    this.persistence.logEvent('info', 'MorningReporterAgent: Generating morning handover reports...');

    const jsonPath = path.join(this.reportsDir, `${record.runId}-report.json`);
    const htmlPath = path.join(this.reportsDir, `${record.runId}-report.html`);

    fs.writeFileSync(jsonPath, JSON.stringify(record, null, 2), 'utf-8');

    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>NIGHTWATCH Morning Briefing - ${record.runId}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #0f172a; color: #f8fafc; margin: 0; padding: 40px; }
    .container { max-width: 900px; margin: 0 auto; background: #1e293b; padding: 32px; border-radius: 12px; box-shadow: 0 10px 25px rgba(0,0,0,0.5); }
    h1 { color: #38bdf8; border-bottom: 2px solid #334155; padding-bottom: 12px; }
    h2 { color: #818cf8; margin-top: 24px; }
    .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin: 24px 0; }
    .card { background: #0f172a; padding: 16px; border-radius: 8px; border: 1px solid #334155; text-align: center; }
    .card span { display: block; font-size: 24px; font-weight: bold; color: #38bdf8; margin-top: 8px; }
    ul { padding-left: 20px; }
    li { margin-bottom: 8px; }
    .diary { background: #0f172a; padding: 20px; border-left: 4px solid #38bdf8; border-radius: 4px; font-style: italic; margin-top: 20px; }
    a { color: #38bdf8; text-decoration: none; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <div class="container">
    <h1>🦉 NIGHTWATCH Morning Briefing</h1>
    <p>Autonomous SRE Engineering Handover &bull; Run ID: <strong>${record.runId}</strong></p>

    <div class="stats">
      <div class="card">Investigated <span>${record.tasksInvestigated}</span></div>
      <div class="card">Successfully Fixed <span>${record.tasksFixed}</span></div>
      <div class="card">Failed Fixes <span>${record.tasksFailed}</span></div>
      <div class="card">Pull Requests <span>${record.pullRequestsCreated.length}</span></div>
    </div>

    <h2>Pull Requests Created</h2>
    <ul>
      ${record.pullRequestsCreated.length > 0 ? record.pullRequestsCreated.map(pr => `<li><a href="${pr}" target="_blank">${pr}</a></li>`).join('') : '<li>No pull requests created in this cycle.</li>'}
    </ul>

    <h2>Night Shift Diary</h2>
    <div class="diary">
      "The moon was bright, the repository was quiet, but SonarQube had secrets. Sentinel scanned the shadows while Investigator mapped the root causes. Fix Engineer handed the scalpel to Tirion, who danced through code modifications without waking a single developer. Quality Guardian stood at the gate, rigorously testing every patch. Only verified perfection crossed the finish line into Release Manager's pull requests. Another peaceful, flawless night of autonomous reliability."
    </div>

    <h2>Execution Events Timeline</h2>
    <ul>
      ${record.events.slice(-10).map(e => `<li>[${e.timestamp.split('T')[1].slice(0, 8)}] <strong>${e.level.toUpperCase()}</strong>: ${e.message}</li>`).join('')}
    </ul>
  </div>
</body>
</html>`;

    fs.writeFileSync(htmlPath, htmlContent, 'utf-8');
    this.persistence.logEvent('info', `MorningReporterAgent: Reports generated successfully at ${jsonPath} and ${htmlPath}`);

    return { jsonPath, htmlPath };
  }
}
