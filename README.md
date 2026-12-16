# 🦉 NIGHTWATCH

**Autonomous Overnight Software Reliability Engineering System**

*WeMakeDevs Night Shift 2026 Hackathon Submission*

---

## Product Vision

Your engineering team leaves at night. **NIGHTWATCH** investigates repository quality issues, delegates code modifications to **Tirion** (`tirion --prompt`), independently verifies the changes using automated tests and SonarQube, and prepares safe, idempotent GitHub pull requests.

---

## Architecture & Omega Agents

NIGHTWATCH is fully orchestrated using **Omega** (`@future-agi/omega-core`, `@future-agi/omega-sdk`, `@future-agi/omega-memory`) with durable execution state and crash recovery:

1. **Sentinel Agent**: Monitors GitHub repositories and SonarQube issues, detecting new and unresolved findings and creating investigation tasks without duplicates.
2. **Investigator Agent**: Examines SonarQube findings, inspects affected source files, analyzes root causes, classifies severity and risk, and produces structured investigation reports.
3. **Fix Engineer Agent**: Delegates actual code modifications to Tirion (`tirion --prompt`) working in isolated Git branches, capturing modified files and diffs.
4. **Quality Guardian Agent**: Independently runs automated tests, linting, type checks, and SonarQube analysis, verifying quality gate results and enforcing bounded retries.
5. **Release Manager Agent**: Prepares GitHub pull requests with comprehensive test and SonarQube evidence, utilizing idempotency keys to prevent duplicate PR creation.
6. **Morning Reporter Agent**: Collects evidence from every agent, generating executive handovers in JSON and attractive HTML formats complete with the **Night Shift Diary**.

---

## Quickstart & Installation

1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables (copy `.env.example` to `.env`):
   ```bash
   cp .env.example .env
   ```
3. Build the project:
   ```bash
   npm run build
   ```
4. Run the test suite:
   ```bash
   npm test
   ```
5. Run a single NIGHTWATCH cycle:
   ```bash
   npm start
   ```
6. Run in autonomous 6-hour daemon mode:
   ```bash
   node dist/index.js daemon
   ```

---

## License

MIT
