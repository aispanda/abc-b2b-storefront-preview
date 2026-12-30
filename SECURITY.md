# Security policy

## Scope
This repository is a fictional demo and learning resource. It is not a production service and must not be used as one. Reports about this repository's own code, workflows and configuration are welcome.

## Report a vulnerability
Use GitHub private vulnerability reporting: open the Security tab and choose Report a vulnerability, or go to https://github.com/aispanda/abc-b2b-storefront-preview/security/advisories/new. Do not open a public issue. No email address is monitored.

## What is scanned
Every push to main and pull request runs gitleaks over full history, dependency review on pull requests, and the repository file type check. A weekly OpenSSF Scorecard scan publishes supply chain results and uploads SARIF. The CodeQL workflow scans GitHub Actions and JavaScript. See `.github/workflows/security-scan.yml`, `.github/workflows/codeql.yml` and `.github/workflows/scorecard.yml`.

## No warranty
Provided as is, without warranty of any kind. See [LICENSE](LICENSE) (MIT).
