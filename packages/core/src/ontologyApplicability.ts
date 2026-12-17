import { isTemporalRange, inspectTemporalLiteral, TEMPORAL_LITERAL_VERSION, type TemporalFindingReason } from './temporalLiteral.js';
import { isRestrictedIntegerRange, inspectIntegerLiteral, INTEGER_LITERAL_VERSION, INTEGER_BOUNDS, type IntegerFindingReason } from './integerLiteral.js';
import type { ParsedCsv } from './csv.js';
import { LITERAL_LANGUAGE_VERSION, RDF_LANG_STRING, literalLanguageStatus, normalizeLiteralLanguage, supportsLanguageLiteralProperty } from './literalLanguage.js';
import { inspectNamedClassAssignments } from './ontologyDisjointness.js';
import { LEXICAL_LITERAL_CONSTRAINT_VERSION, LENGTH_LITERAL_CONSTRAINT_VERSION, ALLOWED_LITERAL_CONSTRAINT_VERSION, literalConstraintMethodVersion, hasLiteralConstraintViolations, NUMERIC_LITERAL_CONSTRAINT_VERSION, normalizeLiteralValuePolicy, inspectLiteralConstraints, LITERAL_CONSTRAINT_VERSION, type LiteralValuePolicy } from './literalConstraints.js';
import type { inspectOntology } from './ontologyInspection.js';
import { NAMED_RDFS_LIMITS, ontologyClassMembership, ontologyReasoningObservation, type NamedRdfsContext, type ClassMembershipStatus } from './ontologyHierarchy.js';
import { hasExpressionClassRules, hasNumericClassRules, hasCompoundClassRules, conditionalClassMatchReport, rowSubjectClasses, rowSubjectClassesForRow, normalizeConditionalClasses, type ConditionalClassRule } from './rowSubjectModel.js';

export const ONTOLOGY_APPLICABILITY_VERSION = 'sodpub-ontology-applicability-1';
export const MULTI_CLASS_ONTOLOGY_APPLICABILITY_VERSION = 'sodpub-ontology-applicability-2';
export const LANGUAGE_ONTOLOGY_APPLICABILITY_VERSION = 'sodpub-ontology-applicability-14';
export const ontologyApplicabilityVersion = (additionalClassIRIs?: string[], conditionalClasses?: ConditionalClassRule[]) => hasExpressionClassRules(conditionalClasses) ? 'sodpub-ontology-applicability-13' : hasNumericClassRules(conditionalClasses) ? 'sodpub-ontology-applicability-5' : hasCompoundClassRules(conditionalClasses) ? 'sodpub-ontology-applicability-4' : conditionalClasses?.length ? 'sodpub-ontology-applicability-3' : additionalClassIRIs?.length ? MULTI_CLASS_ONTOLOGY_APPLICABILITY_VERSION : ONTOLOGY_APPLICABILITY_VERSION;
type Property = ReturnType<typeof inspectOntology>['properties'][number];
const xsd = 'http://www.w3.org/2001/XMLSchema#';
export const ontologyPropertyMethodVersion = (additionalClassIRIs?: string[], conditionalClasses?: ConditionalClassRule[], valuePolicy?: LiteralValuePolicy,
  range?: string | null, language?: string) => range === RDF_LANG_STRING || language !== undefined ? LANGUAGE_ONTOLOGY_APPLICABILITY_VERSION
  : hasExpressionClassRules(conditionalClasses) ? ontologyApplicabilityVersion(additionalClassIRIs, conditionalClasses)
    : valuePolicy ? literalConstraintMethodVersion(valuePolicy) : isRestrictedIntegerRange(range ?? null) ? 'sodpub-ontology-applicability-7'
      : isTemporalRange(range ?? null) ? 'sodpub-ontology-applicability-6' : ontologyApplicabilityVersion(additionalClassIRIs, conditionalClasses);

/** Deliberately bounded lexical policy, not full XSD or OWL conformance. */
export function checkOntologyLiteral(value: string, range: string): 'valid' | 'invalid' | 'unassessed' {
  if (isRestrictedIntegerRange(range)) return inspectIntegerLiteral(value, range.slice(xsd.length)).result;
  if (isTemporalRange(range)) return inspectTemporalLiteral(value, range === xsd + 'time' ? 'time' : 'dateTime').result;
  if (range === xsd + 'string' || range === RDF_LANG_STRING) return /[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/u.test(value) ? 'invalid' : 'valid';
  if (range === xsd + 'integer') return /^[+-]?\d+$/.test(value) ? 'valid' : 'invalid';
  if (range === xsd + 'decimal') return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value) ? 'valid' : 'invalid';
  if (range === xsd + 'boolean') return /^(true|false|0|1)$/.test(value) ? 'valid' : 'invalid';
  if (range === xsd + 'date') {
    // Other XSD date forms (timezones, signed/extended years) need a separate policy.
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-')) return 'unassessed';
    const year = Number(value.slice(0, 4)), month = Number(value.slice(5, 7)), day = Number(value.slice(8, 10));
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    return month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1] ? 'valid' : 'invalid';
  }
  return 'unassessed';
}

export function checkOntologyProperty(csv: ParsedCsv, columnIndex: number, classIRI: string, property: Property, additionalClassIRIs?: string[], conditionalInput?: ConditionalClassRule[], policyInput?: LiteralValuePolicy, hierarchy?: NamedRdfsContext, languageInput?: unknown) {
  if (!Number.isInteger(columnIndex) || columnIndex < 0 || columnIndex >= csv.header.length) throw new Error('Invalid column index');
  const classIRIs = rowSubjectClasses({ classIRI, additionalClassIRIs });
  const valuePolicy = normalizeLiteralValuePolicy(policyInput);
  const language = normalizeLiteralLanguage(languageInput);
  const constraints = valuePolicy ? inspectLiteralConstraints(csv, columnIndex, valuePolicy) : undefined;
  const conditionalClasses = normalizeConditionalClasses(csv, classIRIs, conditionalInput);
  const expressionClassReports = conditionalClasses?.filter(rule => rule.expression !== undefined).map(rule => conditionalClassMatchReport(rule, csv.rows.slice(1)));
  const invalidClassNumbers = expressionClassReports?.some(report => (report.numericInvalidRows ?? 0) > 0) ?? false;
  const classCheck = inspectNamedClassAssignments((function* () { for (let i = 1; i < csv.rows.length; i++) yield { row: i, classIRIs: rowSubjectClassesForRow({ classIRI, additionalClassIRIs, conditionalClasses }, csv.rows[i]) }; })(), hierarchy);
  const uniformMembership = ontologyClassMembership(classIRIs, property.domains, hierarchy);
  let domain: ClassMembershipStatus = conditionalClasses && property.domains.length > 0 && property.domains.every(d => d.kind === 'NamedNode') ? 'direct-match' : uniformMembership.status;
  const classProofs = [...uniformMembership.proofs];
  let inferredMembership = uniformMembership.inferred;
  const domainFindings: Array<{ row: number; missingClassIRIs: string[] }> = [];
  let domainMismatchRows = 0;
  const range = property.ranges.length === 1 && property.ranges[0].kind === 'NamedNode' ? property.ranges[0].value : null;
  const languageStatus = literalLanguageStatus(range, language);
  const languageRangeSupported = supportsLanguageLiteralProperty(property) && (range === RDF_LANG_STRING || language !== undefined);
  const supported = property.literalRangeSupported || languageRangeSupported;
  const literalRange = languageRangeSupported && language ? RDF_LANG_STRING : range;
  const temporalCounts = isTemporalRange(range) ? { withTimezone: 0, withoutTimezone: 0 } : undefined;
  const counts = { empty: 0, valid: 0, invalid: 0, unassessed: 0 };
  const findings: Array<{ row: number; value: string; result: 'invalid' | 'unassessed'; reason?: TemporalFindingReason | IntegerFindingReason }> = [];
  csv.rows.slice(1).forEach((row, i) => {
    const value = row[columnIndex];
    // Only the exact empty string is missing; tokens such as NA/null/- remain values.
    if (value === '') { counts.empty++; return; }
    if (conditionalClasses) {
      const types = rowSubjectClassesForRow({ classIRI, additionalClassIRIs, conditionalClasses }, row);
      const membership = ontologyClassMembership(types, property.domains, hierarchy), missingClassIRIs = membership.missingClassIRIs;
      if (membership.inferred) inferredMembership = true;
      if (domain !== 'unproven' && membership.status === 'hierarchy-match') domain = 'hierarchy-match';
      for (const proof of membership.proofs) if (classProofs.length < NAMED_RDFS_LIMITS.proofs && !classProofs.some(entry => entry.declaredClassIRI === proof.declaredClassIRI && entry.requiredClassIRI === proof.requiredClassIRI)) classProofs.push(proof);
      if (missingClassIRIs.length) {
        domain = 'unproven'; domainMismatchRows++;
        if (domainFindings.length < 20) domainFindings.push({ row: i + 1, missingClassIRIs });
      }
    }
    const temporal = supported && isTemporalRange(range) ? inspectTemporalLiteral(value, range === xsd + 'time' ? 'time' : 'dateTime') : undefined;
    const integer = supported && isRestrictedIntegerRange(range) ? inspectIntegerLiteral(value, range!.slice(xsd.length)) : undefined;
    const literal = temporal ?? integer;
    const result = literal?.result ?? (supported && literalRange ? checkOntologyLiteral(value, literalRange) : 'unassessed');
    if (temporal?.result === 'valid' && temporalCounts) temporalCounts[temporal.hasTimezone ? 'withTimezone' : 'withoutTimezone']++;
    counts[result]++;
    if (result !== 'valid' && findings.length < 20) findings.push({ row: i + 1, value: value.slice(0, 200), result, ...(literal && literal.result !== 'valid' ? { reason: literal.reason } : {}) });
  });
  const reasons: string[] = property.reasons.filter(reason => !languageRangeSupported || reason !== 'unsupported-or-missing-literal-range');
  if (languageStatus === 'required') reasons.push('literal-language-required');
  if (languageStatus === 'range-mismatch') reasons.push('literal-language-range-mismatch');
  if (domain === 'unproven') reasons.push(property.domains.length ? 'domain-unproven' : 'domain-absent');
  if (!counts.valid && !counts.invalid && !counts.unassessed) reasons.push('no-values');
  if (counts.empty) reasons.push('empty-values');
  if (counts.invalid) reasons.push('invalid-values');
  if (counts.unassessed) reasons.push('unassessed-values');
  if (constraints?.missingRequired) reasons.push('required-value-missing');
  if (constraints?.duplicateRows) reasons.push('duplicate-value');
  if (constraints?.invalidNumericValues) reasons.push('numeric-value-unassessed');
  if (constraints?.outsideNumericRange) reasons.push('numeric-value-outside-range');
  if (constraints?.disallowedValues) reasons.push('value-not-allowed');
  if (invalidClassNumbers) reasons.push('class-expression-invalid-number');
  if (classCheck?.conflictingRows) reasons.push('named-class-conflict');
  const status = counts.invalid > 0 || hasLiteralConstraintViolations(constraints) || invalidClassNumbers || classCheck?.conflictingRows ? 'invalid-values' as const
    : languageStatus !== 'required' && languageStatus !== 'range-mismatch' && domain !== 'unproven' && supported && counts.valid > 0 && counts.unassessed === 0 ? 'compatible-within-scope' as const : 'needs-modeling' as const;
  return { methodVersion: ontologyPropertyMethodVersion(additionalClassIRIs, conditionalClasses, valuePolicy, range, language),
    ...(languageStatus !== 'not-applied' ? { literalLanguageVersion: LITERAL_LANGUAGE_VERSION, languageStatus, ...(language ? { language } : {}) } : {}),
    ...(languageRangeSupported && language ? { literalDatatype: RDF_LANG_STRING } : {}),
    ...(expressionClassReports?.length ? { expressionClassReports } : {}),
    ...(classCheck ? { classCheck } : {}),
    ...(valuePolicy ? { valuePolicy, constraints, constraintPolicyVersion: valuePolicy.lexicalRules ? LEXICAL_LITERAL_CONSTRAINT_VERSION : valuePolicy.lengthRange ? LENGTH_LITERAL_CONSTRAINT_VERSION : valuePolicy.allowedValues ? ALLOWED_LITERAL_CONSTRAINT_VERSION : valuePolicy.numericRange ? NUMERIC_LITERAL_CONSTRAINT_VERSION : LITERAL_CONSTRAINT_VERSION } : {}),
    ...(isRestrictedIntegerRange(range) ? { literalPolicyVersion: INTEGER_LITERAL_VERSION, integerBounds: INTEGER_BOUNDS[range!.slice(xsd.length)] } : {}),
    ...(temporalCounts ? { literalPolicyVersion: TEMPORAL_LITERAL_VERSION, temporalCounts } : {}), columnIndex, columnName: csv.header[columnIndex], classIRI,
    ...(conditionalClasses ? { conditionalClasses, domainMismatchRows, domainFindings } : {}),
    ...(additionalClassIRIs?.length ? { classIRIs } : {}),
    propertyIRI: property.iri, domains: property.domains, range, domain, status, counts, rowCount: csv.records.length, findings, reasons,
    ...(hierarchy ? { ontologyReasoning: ontologyReasoningObservation(hierarchy), classProofs } : {}),
    assignmentsApplied: false as const, inferenceApplied: !!hierarchy && (inferredMembership
      || JSON.stringify(property.domains) !== JSON.stringify(property.declaredDomains) || JSON.stringify(property.ranges) !== JSON.stringify(property.declaredRanges)) };
}
