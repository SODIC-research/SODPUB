import type { ChangeSuggestion, QualityReport, ValidationResult } from "./types.js";

export const REPORT_RENDER_LIMITS = { htmlBytes: 16 * 1024 * 1024, pdfBytes: 16 * 1024 * 1024 } as const;

export type HtmlReportInput = {
  jobId: string;
  title: string;
  qualityBefore: QualityReport;
  qualityAfter: QualityReport;
  validation: ValidationResult;
  changes: ChangeSuggestion[];
};

export type PdfReportInput = {
  jobId: string;
  title: string;
  qualityBefore: QualityReport;
  qualityAfter: QualityReport;
  validation?: ValidationResult;
  changes: ChangeSuggestion[];
};

export type PublicationReportBytes = { html: string; pdf: Uint8Array };
