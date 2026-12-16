import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

export interface NightwatchConfig {
  githubToken: string;
  githubRepository: string;
  githubBaseBranch: string;
  sonarQubeHostUrl: string;
  sonarQubeToken: string;
  sonarQubeProjectKey: string;
  pollIntervalMinutes: number;
  runDurationHours: number;
  workspaceDir: string;
  logLevel: string;
  agentTimeoutSeconds: number;
  maxRetries: number;
  model: string;
  geminiApiKey: string;
}

export function loadConfig(): NightwatchConfig {
  const config: NightwatchConfig = {
    githubToken: process.env.GITHUB_TOKEN || '',
    githubRepository: process.env.GITHUB_REPOSITORY || 'owner/repository',
    githubBaseBranch: process.env.GITHUB_BASE_BRANCH || 'main',
    sonarQubeHostUrl: process.env.SONARQUBE_HOST_URL || 'https://sonarcloud.io',
    sonarQubeToken: process.env.SONARQUBE_TOKEN || '',
    sonarQubeProjectKey: process.env.SONARQUBE_PROJECT_KEY || 'project_key',
    pollIntervalMinutes: parseInt(process.env.POLL_INTERVAL_MINUTES || '30', 10),
    runDurationHours: parseInt(process.env.RUN_DURATION_HOURS || '6', 10),
    workspaceDir: process.env.WORKSPACE_DIR || path.resolve('runs/workspace'),
    logLevel: process.env.LOG_LEVEL || 'info',
    agentTimeoutSeconds: parseInt(process.env.AGENT_TIMEOUT_SECONDS || '300', 10),
    maxRetries: parseInt(process.env.MAX_RETRIES || '3', 10),
    model: process.env.NIGHTWATCH_MODEL || 'google:gemini-2.5-flash',
    geminiApiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '',
  };

  return config;
}
