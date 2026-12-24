---
description: Reviews application code for concrete security vulnerabilities and actionable mitigations
---

# Security Analysis

Use this skill when changed code handles untrusted input, authentication, authorization, sensitive data, persistence, or payment flows.

## Review principles

- Trace untrusted data from its source to SQL, shell commands, HTML, file paths, network requests, and deserialization boundaries.
- Check authorization at the point of access; do not infer that an identifier supplied by a caller is authorized.
- Look for credential exposure, unsafe logging, sensitive-data retention, insecure cryptography, and missing validation.
- For payment code, identify whether card data is handled directly and whether failures or declines are distinguished safely.
- Verify each finding against the actual changed code and report only exploitable or meaningful risks; avoid speculative claims.

## Findings

For every issue, include the affected file and line, concrete evidence, severity, realistic impact, and a minimal actionable fix. Prefer prepared statements, context-aware output encoding, established security libraries, and explicit authorization checks over custom sanitization.
