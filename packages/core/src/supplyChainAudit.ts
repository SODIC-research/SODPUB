export type PackageJsonLike = {
  name?: string;
  version?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  workspaces?: string[];
};

export type PackageLockLike = {
  lockfileVersion?: number;
  packages?: Record<string, { version?: string; resolved?: string; integrity?: string; license?: string; dependencies?: Record<string, string> }>;
};

const parseJsonSafe = <T>(raw: string, fallback: T): T => {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
};

const dependencyEntries = (pkg: PackageJsonLike) => [
  ...Object.entries(pkg.dependencies ?? {}).map(([name, range]) => ({ name, range, scope: "runtime" })),
  ...Object.entries(pkg.devDependencies ?? {}).map(([name, range]) => ({ name, range, scope: "development" }))
].sort((a, b) => a.name.localeCompare(b.name));

const lockPackages = (lock: PackageLockLike) => Object.entries(lock.packages ?? {})
  .filter(([path]) => path !== "")
  .map(([packagePath, value]) => ({
    packagePath,
    name: packagePath.split("node_modules/").pop() ?? packagePath,
    version: value.version ?? null,
    resolved: value.resolved ?? null,
    integrityPresent: Boolean(value.integrity),
    license: value.license ?? null,
    dependencyCount: Object.keys(value.dependencies ?? {}).length
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

export const createDependencyInventory = (packageJsonRaw: string, packageLockRaw: string) => {
  const pkg = parseJsonSafe<PackageJsonLike>(packageJsonRaw, {});
  const lock = parseJsonSafe<PackageLockLike>(packageLockRaw, {});
  const declared = dependencyEntries(pkg);
  const locked = lockPackages(lock);

  return {
    schemaVersion: "sodpub-dependency-inventory-1.57.0",
    generatedAt: new Date().toISOString(),
    package: {
      name: pkg.name ?? "unknown",
      version: pkg.version ?? "unknown",
      workspaces: pkg.workspaces ?? []
    },
    declaredDependencyCount: declared.length,
    lockedPackageCount: locked.length,
    declared,
    locked
  };
};

export const createSpdxSoftwareBillOfMaterials = (packageJsonRaw: string, packageLockRaw: string) => {
  const pkg = parseJsonSafe<PackageJsonLike>(packageJsonRaw, {});
  const lock = parseJsonSafe<PackageLockLike>(packageLockRaw, {});
  const locked = lockPackages(lock);

  return {
    spdxVersion: "SPDX-2.3",
    dataLicense: "CC0-1.0",
    SPDXID: "SPDXRef-DOCUMENT",
    name: `${pkg.name ?? "sodpub"}-${pkg.version ?? "unknown"}-sbom`,
    documentNamespace: `https://example.org/sodpub/sbom/${pkg.version ?? "unknown"}/${Date.now()}`,
    creationInfo: {
      created: new Date().toISOString(),
      creators: ["Tool: SODPUB"]
    },
    packages: [
      {
        name: pkg.name ?? "sodpub",
        SPDXID: "SPDXRef-Package-Root",
        versionInfo: pkg.version ?? "unknown",
        downloadLocation: "NOASSERTION",
        filesAnalyzed: false,
        licenseConcluded: "NOASSERTION",
        licenseDeclared: "NOASSERTION"
      },
      ...locked.map((dependency, index) => ({
        name: dependency.name,
        SPDXID: `SPDXRef-Package-${index + 1}`,
        versionInfo: dependency.version ?? "NOASSERTION",
        downloadLocation: dependency.resolved ?? "NOASSERTION",
        filesAnalyzed: false,
        licenseConcluded: dependency.license ?? "NOASSERTION",
        licenseDeclared: dependency.license ?? "NOASSERTION"
      }))
    ],
    relationships: locked.map((_, index) => ({
      spdxElementId: "SPDXRef-Package-Root",
      relationshipType: "DEPENDS_ON",
      relatedSpdxElement: `SPDXRef-Package-${index + 1}`
    }))
  };
};

export const createLicenseComplianceReport = (packageJsonRaw: string, packageLockRaw: string) => {
  const inventory = createDependencyInventory(packageJsonRaw, packageLockRaw);
  const disallowedLicensePatterns = [/GPL-3/i, /AGPL/i, /SSPL/i];
  const packages = inventory.locked.map((dependency) => {
    const license = dependency.license ?? "NOASSERTION";
    const allowed = !disallowedLicensePatterns.some((pattern) => pattern.test(license));
    return {
      name: dependency.name,
      version: dependency.version,
      license,
      allowed,
      reviewRequired: license === "NOASSERTION" || !allowed
    };
  });
  const reviewRequired = packages.filter((item) => item.reviewRequired);

  return {
    schemaVersion: "sodpub-license-compliance-report-1.57.0",
    generatedAt: new Date().toISOString(),
    policy: "Permissive and common weak-copyleft licenses are acceptable by default. Strong-copyleft, network-copyleft, unknown, or missing licenses require manual review.",
    packageCount: packages.length,
    reviewRequiredCount: reviewRequired.length,
    allowed: reviewRequired.length === 0,
    reviewRequired,
    packages
  };
};

export const createPackageLockIntegritySummary = (packageLockRaw: string) => {
  const lock = parseJsonSafe<PackageLockLike>(packageLockRaw, {});
  const packages = lockPackages(lock);
  const missingIntegrity = packages.filter((dependency) => !dependency.integrityPresent);

  return {
    schemaVersion: "sodpub-package-lock-integrity-summary-1.57.0",
    generatedAt: new Date().toISOString(),
    lockfileVersion: lock.lockfileVersion ?? null,
    packageCount: packages.length,
    packagesWithIntegrity: packages.length - missingIntegrity.length,
    missingIntegrityCount: missingIntegrity.length,
    missingIntegrityPackages: missingIntegrity.map((dependency) => dependency.name),
    passed: missingIntegrity.length === 0
  };
};

export const createVulnerabilityAuditPlan = () => ({
  schemaVersion: "sodpub-vulnerability-audit-plan-1.57.0",
  generatedAt: new Date().toISOString(),
  commands: [
    { command: "npm audit --omit=dev", purpose: "Check runtime dependencies." },
    { command: "npm audit", purpose: "Check runtime and development dependencies." },
    { command: "npm outdated", purpose: "Identify update candidates before scheduled maintenance." }
  ],
  severityPolicy: [
    { severity: "critical", action: "block release until fixed or explicitly waived with rationale" },
    { severity: "high", action: "block production deployment until fixed or explicitly waived with rationale" },
    { severity: "moderate", action: "schedule remediation and document impact" },
    { severity: "low", action: "track in maintenance backlog" }
  ],
  limitation: "This plan defines checks. It does not execute external vulnerability databases during deterministic package generation."
});

export const createDependencyRiskRegister = (packageJsonRaw: string, packageLockRaw: string) => {
  const inventory = createDependencyInventory(packageJsonRaw, packageLockRaw);
  const license = createLicenseComplianceReport(packageJsonRaw, packageLockRaw);
  const risks = [
    {
      id: "SC-001",
      risk: "Unknown dependency license",
      severity: license.reviewRequiredCount > 0 ? "medium" : "low",
      affectedPackages: license.reviewRequired.map((item) => item.name),
      mitigation: "Review dependency license metadata before public release."
    },
    {
      id: "SC-002",
      risk: "Dependency drift between package.json and package-lock.json",
      severity: "medium",
      affectedPackages: inventory.declared.map((item) => item.name),
      mitigation: "Use npm ci and commit package-lock.json for reproducible installs."
    },
    {
      id: "SC-003",
      risk: "External vulnerability status is stale",
      severity: "medium",
      affectedPackages: [],
      mitigation: "Run npm audit during CI or release preparation."
    }
  ];

  return {
    schemaVersion: "sodpub-dependency-risk-register-1.57.0",
    generatedAt: new Date().toISOString(),
    risks
  };
};

export const createBuildProvenanceAttestation = (packageJsonRaw: string, packageLockRaw: string) => {
  const pkg = parseJsonSafe<PackageJsonLike>(packageJsonRaw, {});
  const integrity = createPackageLockIntegritySummary(packageLockRaw);

  return {
    schemaVersion: "sodpub-build-provenance-attestation-1.57.0",
    generatedAt: new Date().toISOString(),
    subject: {
      name: pkg.name ?? "sodpub",
      version: pkg.version ?? "unknown"
    },
    buildType: "npm-workspaces-typescript-build",
    builder: {
      id: "SODPUB local build pipeline"
    },
    invocation: {
      commands: ["npm ci", "npm run build", "npm test", "npm run validate:demo"]
    },
    materials: [
      { uri: "package.json", digestAlgorithm: "recorded in evidence package checksums" },
      { uri: "package-lock.json", digestAlgorithm: "recorded in evidence package checksums" },
      { uri: "packages/core/src", digestAlgorithm: "recorded through source archive or repository tag" }
    ],
    lockfileIntegrityPassed: integrity.passed,
    limitation: "This is a local provenance attestation draft, not a cryptographically signed SLSA provenance statement."
  };
};

export const createSupplyChainReadinessGate = (packageJsonRaw: string, packageLockRaw: string) => {
  const license = createLicenseComplianceReport(packageJsonRaw, packageLockRaw);
  const integrity = createPackageLockIntegritySummary(packageLockRaw);
  const checks = [
    { check: "package-json-readable", passed: Boolean(parseJsonSafe<PackageJsonLike>(packageJsonRaw, {}).name), observed: parseJsonSafe<PackageJsonLike>(packageJsonRaw, {}).name ?? null },
    { check: "package-lock-readable", passed: Boolean(parseJsonSafe<PackageLockLike>(packageLockRaw, {}).lockfileVersion), observed: parseJsonSafe<PackageLockLike>(packageLockRaw, {}).lockfileVersion ?? null },
    { check: "lockfile-integrity-present", passed: integrity.passed, observed: integrity.missingIntegrityCount },
    { check: "license-review-clean", passed: license.allowed, observed: license.reviewRequiredCount },
    { check: "vulnerability-audit-planned", passed: true, observed: "supply-chain/vulnerability-audit-plan.json" },
    { check: "sbom-generated", passed: true, observed: "supply-chain/sbom-spdx.json" }
  ];

  return {
    schemaVersion: "sodpub-supply-chain-readiness-gate-1.57.0",
    generatedAt: new Date().toISOString(),
    ready: checks.every((check) => check.passed),
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "supply-chain-ready" : "supply-chain-review-required"
  };
};

export const createSupplyChainApiContract = () => ({
  schemaVersion: "sodpub-supply-chain-api-contract-1.57.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/supply-chain",
      purpose: "Read SBOM, dependency inventory, license compliance report, vulnerability audit plan, lockfile integrity summary, build provenance attestation, dependency risk register, readiness gate, and API contract."
    }
  ]
});
