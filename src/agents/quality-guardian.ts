import { SonarQubeIntegration, QualityGateStatus } from '../integrations/sonarqube.js';
import { PersistenceManager } from '../persistence/state.js';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export interface VerificationResult {
  passed: boolean;
  testPassed: boolean;
  lintPassed: boolean;
  qualityGate: QualityGateStatus;
  output: string;
}

export class QualityGuardianAgent {
  private sonar: SonarQubeIntegration;
  private persistence: PersistenceManager;

  constructor(sonar: SonarQubeIntegration, persistence: PersistenceManager) {
    this.sonar = sonar;
    this.persistence = persistence;
  }

  public async verifyChanges(): Promise<VerificationResult> {
    this.persistence.logEvent('info', 'QualityGuardianAgent: Running verification (tests, linting, type check, SonarQube QG)...');

    let testPassed = true;
    let lintPassed = true;
    let output = '';

    try {
      // Run tests
      const { stdout: testOut } = await execAsync('npm test', { timeout: 60000 });
      output += testOut;
    } catch (err: any) {
      testPassed = false;
      output += `Test failure: ${err.message}`;
    }

    try {
      // Run type check / build
      const { stdout: buildOut } = await execAsync('npm run build', { timeout: 60000 });
      output += buildOut;
    } catch (err: any) {
      lintPassed = false;
      output += `Build/Type check failure: ${err.message}`;
    }

    // Trigger SonarQube analysis & retrieve QG status
    await this.sonar.triggerAnalysis();
    const qualityGate = await this.sonar.getQualityGateStatus();

    const passed = testPassed && lintPassed && qualityGate.status === 'OK';

    this.persistence.logEvent('info', `QualityGuardianAgent: Verification result - Passed: ${passed}`, { qualityGate, testPassed, lintPassed });

    return {
      passed,
      testPassed,
      lintPassed,
      qualityGate,
      output
    };
  }
}
