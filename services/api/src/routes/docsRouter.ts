import type { Express } from "express";
import {
  createApiClientGenerationPlan,
  createApiDocsReadinessGate,
  createApiDocumentationPortalSpec,
  createApiExampleRequests,
  createOpenApiApiContract,
  createOpenApiEndpointIndex,
  createOpenApiSpec,
  createPostmanCollection,
  createArchitectureDecisionRecordIndex,
  createDeveloperDocumentationApiContract,
  createDeveloperOnboardingGuide,
  createDissertationIntegrationGuide,
  createDocumentationReadinessGate,
  createDocumentationSiteMap,
  createEvidencePackageGuide,
  createLocalDemoRunbook,
  createTroubleshootingKnowledgeBase,
  createAutomationScriptIndex,
  createBatchEvaluationCommandContract,
  createCliApiContract,
  createCliCommandCatalog,
  createCliOutputSchema,
  createCommandReadinessGate,
  createEnvironmentDiagnosticsPlan,
  createPackageValidationCommandContract,
  createResearcherCommandCookbook
} from "@sodpub/core";

export const registerDocsRoutes = (app: Express) => {
  app.get("/api/docs/openapi.json", (_req, res) => {
    res.json(createOpenApiSpec());
  });

  app.get("/api/docs/postman.json", (_req, res) => {
    res.json(createPostmanCollection());
  });

  app.get("/api/docs/swagger", (_req, res) => {
    res.type("html").send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>SODPUB API Swagger UI</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@500;700&family=Sora:wght@600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css">
  <style>
    :root {
      --background-950: #0b1020;
      --background-900: #121a2b;
      --accent: #ff7a18;
      --accent-soft: #ffb457;
      --info-blue: #2563eb;
      --info-soft: #60a5fa;
      --text: #ffffff;
      --muted: #a8b3cf;
      --surface: rgba(18, 26, 43, 0.78);
      --surface-strong: rgba(28, 38, 60, 0.9);
      --border: rgba(255, 255, 255, 0.18);
      --font-heading: Sora, Inter, ui-sans-serif, system-ui, sans-serif;
      --font-body: Inter, ui-sans-serif, system-ui, sans-serif;
      --font-code: "JetBrains Mono", ui-monospace, monospace;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-width: 320px;
      background:
        radial-gradient(circle at 10% 18%, rgba(37, 99, 235, 0.34), transparent 32rem),
        radial-gradient(circle at 88% 0%, rgba(255, 122, 24, 0.22), transparent 28rem),
        linear-gradient(145deg, var(--background-950), var(--background-900) 58%, #0d1424);
      color: var(--text);
      font-family: var(--font-body);
    }
    body::before {
      content: "";
      position: fixed;
      inset: 0;
      pointer-events: none;
      background-image:
        linear-gradient(rgba(255, 255, 255, 0.04) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255, 255, 255, 0.04) 1px, transparent 1px);
      background-size: 44px 44px;
      mask-image: radial-gradient(circle at center, black, transparent 78%);
    }
    .topbar { display: none; }
    .swaggerShell {
      margin: 0 auto;
      max-width: 1320px;
      padding: 32px;
      position: relative;
      z-index: 1;
    }
    .swaggerHero {
      align-items: center;
      background: linear-gradient(135deg, var(--surface), rgba(255, 255, 255, 0.04));
      border: 1px solid var(--border);
      border-radius: 24px;
      box-shadow: 0 24px 70px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.13);
      display: grid;
      gap: 24px;
      grid-template-columns: minmax(0, 1fr) auto;
      margin-bottom: 24px;
      overflow: hidden;
      padding: 28px;
      position: relative;
    }
    .swaggerHero::after {
      content: "";
      position: absolute;
      right: -10rem;
      top: -12rem;
      width: 26rem;
      height: 26rem;
      border-radius: 50%;
      background: rgba(255, 122, 24, 0.13);
      pointer-events: none;
    }
    .brandMark {
      align-items: center;
      display: flex;
      gap: 16px;
      margin-bottom: 20px;
    }
    .brandIcon {
      align-items: center;
      background: linear-gradient(145deg, #131b2e, #0b1020);
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 16px;
      display: inline-grid;
      height: 52px;
      justify-content: center;
      position: relative;
      width: 52px;
    }
    .brandIcon i {
      background: linear-gradient(180deg, var(--accent-soft), var(--accent));
      border-radius: 999px;
      bottom: 12px;
      position: absolute;
      width: 5px;
    }
    .brandIcon i:nth-child(1) { height: 13px; left: 15px; }
    .brandIcon i:nth-child(2) { height: 19px; left: 24px; }
    .brandIcon i:nth-child(3) { height: 26px; left: 33px; }
    .brandCopy strong {
      color: var(--text);
      display: block;
      font-family: var(--font-heading);
      font-size: 1.45rem;
      line-height: 1;
    }
    .brandCopy span {
      color: var(--accent-soft);
      display: block;
      font-weight: 800;
      margin-top: 5px;
    }
    .swaggerHero h1 {
      color: var(--text);
      font-family: var(--font-heading);
      font-size: clamp(2.2rem, 5vw, 4.5rem);
      line-height: 1;
      margin: 0;
    }
    .swaggerHero p {
      color: var(--muted);
      font-size: 1.05rem;
      line-height: 1.7;
      margin: 16px 0 0;
      max-width: 720px;
    }
    .swaggerHeroLinks {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      justify-content: flex-end;
      position: relative;
      z-index: 1;
    }
    .swaggerHeroLinks a {
      background: linear-gradient(135deg, var(--info-blue), #1d4ed8);
      border: 1px solid rgba(96, 165, 250, 0.36);
      border-radius: 14px;
      color: #ffffff;
      font-weight: 900;
      min-height: 44px;
      padding: 12px 16px;
      text-decoration: none;
    }
    #swagger-ui {
      background: linear-gradient(135deg, var(--surface), rgba(255, 255, 255, 0.04));
      border: 1px solid var(--border);
      border-radius: 24px;
      box-shadow: 0 24px 70px rgba(0, 0, 0, 0.26);
      min-height: 100vh;
      overflow: hidden;
      padding: 12px;
    }
    .swagger-ui,
    .swagger-ui .info .title,
    .swagger-ui .opblock-tag,
    .swagger-ui .opblock .opblock-summary-operation-id,
    .swagger-ui .opblock .opblock-summary-path,
    .swagger-ui .opblock .opblock-summary-description,
    .swagger-ui table thead tr td,
    .swagger-ui table thead tr th,
    .swagger-ui .parameter__name,
    .swagger-ui .parameter__type,
    .swagger-ui .response-col_status,
    .swagger-ui .response-col_description,
    .swagger-ui .model-title,
    .swagger-ui .model,
    .swagger-ui p,
    .swagger-ui label {
      color: var(--text);
      font-family: var(--font-body);
    }
    .swagger-ui .info {
      margin: 18px 0 24px;
    }
    .swagger-ui .info .title,
    .swagger-ui .opblock-tag {
      font-family: var(--font-heading);
    }
    .swagger-ui .info .title small {
      background: var(--accent);
      color: #0b1020;
    }
    .swagger-ui .scheme-container,
    .swagger-ui .opblock,
    .swagger-ui section.models,
    .swagger-ui .model-box,
    .swagger-ui .responses-inner,
    .swagger-ui .opblock-body pre,
    .swagger-ui textarea,
    .swagger-ui input {
      background: var(--surface-strong) !important;
      border-color: var(--border) !important;
      box-shadow: none !important;
    }
    .swagger-ui .opblock {
      border-radius: 16px;
      overflow: hidden;
    }
    .swagger-ui .opblock .opblock-summary {
      border-color: var(--border);
    }
    .swagger-ui .opblock.opblock-get { border-color: rgba(96, 165, 250, 0.55); }
    .swagger-ui .opblock.opblock-post { border-color: rgba(255, 122, 24, 0.55); }
    .swagger-ui .opblock.opblock-delete,
    .swagger-ui .opblock.opblock-put,
    .swagger-ui .opblock.opblock-patch { border-color: rgba(251, 113, 133, 0.55); }
    .swagger-ui .btn,
    .swagger-ui .try-out__btn,
    .swagger-ui .execute {
      border-radius: 12px;
      font-weight: 900;
    }
    .swagger-ui .btn.execute,
    .swagger-ui .execute-wrapper .btn {
      background: linear-gradient(135deg, var(--accent-soft), var(--accent));
      border-color: transparent;
      color: #0b1020;
    }
    .swagger-ui code,
    .swagger-ui pre,
    .swagger-ui .microlight {
      color: var(--muted) !important;
      font-family: var(--font-code) !important;
    }
    @media (max-width: 760px) {
      .swaggerShell { padding: 14px; }
      .swaggerHero {
        grid-template-columns: 1fr;
        padding: 18px;
      }
      .swaggerHeroLinks {
        justify-content: flex-start;
      }
      #swagger-ui {
        border-radius: 18px;
      }
    }
  </style>
</head>
<body>
  <main class="swaggerShell">
    <section class="swaggerHero" aria-label="SODPUB API documentation">
      <div>
        <div class="brandMark">
          <span class="brandIcon" aria-hidden="true"><i></i><i></i><i></i></span>
          <span class="brandCopy"><strong>SODPUB</strong><span>Semantic Open Data Publishing</span></span>
        </div>
        <h1>API Documentation</h1>
        <p>Swagger UI for the SODPUB OpenAPI contract, aligned with the research workbench design system.</p>
      </div>
      <nav class="swaggerHeroLinks" aria-label="API documentation links">
        <a href="/api/docs/openapi.json">OpenAPI JSON</a>
        <a href="/api/docs/postman.json">Postman</a>
        <a href="/api/docs/index">Docs Index</a>
      </nav>
    </section>
    <div id="swagger-ui"></div>
  </main>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>
    window.onload = () => window.ui = SwaggerUIBundle({
      url: "/api/docs/openapi.json",
      dom_id: "#swagger-ui",
      deepLinking: true,
      persistAuthorization: false,
      displayOperationId: true
    });
  </script>
</body>
</html>`);
  });


  app.get("/api/docs/index", (_req, res) => {
    res.json({
      openApiEndpointIndex: createOpenApiEndpointIndex(),
      apiClientGenerationPlan: createApiClientGenerationPlan(),
      apiDocumentationPortalSpec: createApiDocumentationPortalSpec(),
      apiExampleRequests: createApiExampleRequests(),
      apiDocsReadinessGate: createApiDocsReadinessGate(),
      openApiApiContract: createOpenApiApiContract()
    });
  });

  app.get("/api/docs/guides", (_req, res) => {
    res.json({
      developerOnboardingGuide: createDeveloperOnboardingGuide(),
      localDemoRunbook: createLocalDemoRunbook(),
      evidencePackageGuide: createEvidencePackageGuide(),
      architectureDecisionRecordIndex: createArchitectureDecisionRecordIndex(),
      dissertationIntegrationGuide: createDissertationIntegrationGuide(),
      troubleshootingKnowledgeBase: createTroubleshootingKnowledgeBase(),
      documentationSiteMap: createDocumentationSiteMap(),
      documentationReadinessGate: createDocumentationReadinessGate(),
      developerDocumentationApiContract: createDeveloperDocumentationApiContract()
    });
  });

  app.get("/api/cli/commands", (_req, res) => {
    res.json({
      cliCommandCatalog: createCliCommandCatalog(),
      researcherCommandCookbook: createResearcherCommandCookbook(),
      automationScriptIndex: createAutomationScriptIndex(),
      environmentDiagnosticsPlan: createEnvironmentDiagnosticsPlan(),
      packageValidationCommandContract: createPackageValidationCommandContract(),
      batchEvaluationCommandContract: createBatchEvaluationCommandContract(),
      cliOutputSchema: createCliOutputSchema(),
      commandReadinessGate: createCommandReadinessGate(),
      cliApiContract: createCliApiContract()
    });
  });
};
