const ref = (name: string) => ({ $ref: '#/components/schemas/' + name });
const text = (maxLength: number) => ({ type: 'string', maxLength });
const object = (required: string[], properties: Record<string, unknown>) => ({ type: 'object', additionalProperties: false, required, properties });
const list = (maxItems: number, items: unknown) => ({ type: 'array', maxItems, items });
const column = { type: 'integer', minimum: -1, maximum: 19999, description: '-1 is an unfinished choice; nonnegative indexes must fit current source columns.' };
const selection = { type: 'string', pattern: '^(?:0|[1-9][0-9]{0,5})?$', description: 'Empty or canonical positional column selection, below the current column count and 20000.' };
const notes = { actor: { ...text(200), description: 'Unfinished actor text only; the saving account is recorded separately.' }, rationale: text(2000) };
const numeric = object([], { min: text(500), max: text(500), minInclusive: { type: 'boolean' }, maxInclusive: { type: 'boolean' } });
const countRange = object([], { min: { type: 'number', minimum: -1e9, maximum: 1e9 }, max: { type: 'number', minimum: -1e9, maximum: 1e9 } });
const literalPolicy = object([], { required: { type: 'boolean' }, uniqueValues: { type: 'boolean' }, numericRange: numeric,
  allowedValues: list(100, text(500)), lengthRange: countRange,
  lexicalRules: object([], { characterSet: { enum: ['ascii-digits', 'ascii-letters', 'ascii-alphanumeric'] }, prefix: text(500), suffix: text(500), noOuterWhitespace: { const: true } }) });
const referencePolicy = object([], { ...Object.fromEntries(['required', 'forbidSelfReferences', 'uniqueTargets', 'acyclic', 'requireAllTargets'].map(key => [key, { type: 'boolean' }])), targetCardinality: countRange, referenceValues: { const: 'json-arrays-1' } });
function expression(depth = 1): Record<string, unknown> {
  const leaf = object(['operator', 'condition'], { operator: { const: 'condition' }, condition: ref('ModelingConditionDraft') });
  if (depth === 4) return leaf;
  return { oneOf: [leaf, object(['operator', 'operand'], { operator: { const: 'not' }, operand: expression(depth + 1) }),
    object(['operator', 'operands'], { operator: { enum: ['all', 'any'] }, operands: list(8, expression(depth + 1)) })],
    description: 'Unfinished expression order preserved. At most four levels, 24 total nodes and eight conditions, checked structurally. Empty groups and incomplete lexical numeric bounds may be saved, but cannot pass the normal domain preview.' };
}
const classConditionProperties = { columnIndex: selection, equals: text(500), numericRange: numeric };
const conditionChoice = { oneOf: [object(['columnIndex', 'equals'], { columnIndex: column, equals: text(500) }),
  object(['columnIndex', 'numericRange'], { columnIndex: column, numericRange: numeric }), object(['columnIndex', 'nonempty'], { columnIndex: column, nonempty: { const: true } })] };
const simpleClassCondition = { oneOf: [object(['columnIndex', 'equals'], { columnIndex: selection, equals: text(500) }), object(['columnIndex', 'numericRange'], { columnIndex: selection, numericRange: numeric })] };

export const modelingDraftSchemas = {
  LiteralMappingDraftData: { ...object(['column', 'property', 'actor', 'rationale'], {
    column: selection, property: text(4096), valuePolicy: literalPolicy, ...notes
  }), description: 'Unfinished imported-property mapping and raw literal rules. Bound to the existing property options revision; restoration clears assessments and confirmation. Property eligibility and rule validity are checked by the normal preview, not draft storage.' },
  RowRelationDraftData: { ...object(['column', 'components', 'property', 'referencePolicy', 'actor', 'rationale'], {
    column: selection, components: list(3, selection), property: text(4096), referencePolicy, ...notes
  }), description: 'Unfinished same-dataset row reference tuple and rules, bound to the existing relationship options revision. Original order and incomplete choices are retained; no decision or removal intent.' },
  TargetRelationDraftData: { ...object(['targetJobId', 'sourceResourceKey', 'targetResourceKey', 'columns', 'property', 'referencePolicy', 'actor', 'rationale'], {
    targetJobId: { type: 'string', pattern: '^(?:[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})?$', description: 'Empty or another lowercase UUID v4 job. Target availability is not asserted.' },
    sourceResourceKey: text(32), targetResourceKey: text(32), columns: list(4, selection), property: text(4096), referencePolicy, ...notes
  }), description: 'Source-bound unfinished cross-dataset form, using the current primary row-state revision. Child keys and target job remain unverified choices. No target read/lock occurs during draft storage. Restoration clears paired options and requires an explicit current source/target context load, fresh assessment and separate confirmation.' },
  ModelingConditionDraft: conditionChoice,
  ModelingClassRuleDraft: { oneOf: [object(['classIRI', 'expression'], { classIRI: text(4096), expression: expression() }),
    { ...object(['classIRI', 'columnIndex'], { classIRI: text(4096), ...classConditionProperties, and: list(3, simpleClassCondition) }),
      oneOf: [{ required: ['equals'], not: { required: ['numericRange'] } }, { required: ['numericRange'], not: { required: ['equals'] } }] } ] },
  RowModelDraftData: { ...object(['column', 'additionalColumns', 'classKey', 'additionalClasses', 'conditionalClasses', 'prefix', 'actor', 'rationale'], {
    column: selection, additionalColumns: list(3, selection), classKey: { ...text(10000), description: 'Empty or JSON [ontology import ID, class IRI], each string at most 4096 characters; nonempty choice must remain in the current class catalog.' },
    additionalClasses: list(3, text(4096)), conditionalClasses: list(4, ref('ModelingClassRuleDraft')), prefix: text(2000), ...notes
  }), description: 'Unfinished row identity/class model input, including incomplete numeric rules. Current row-model observation revision binds source CSV/CSVW, ontology catalog and existing review/mapping context. No preview, actor attestation, confirmation or accepted model is stored in this payload.' },
  ChildModelDraftData: { ...object(['definition', 'editingKey', 'actor', 'rationale'], {
    definition: object(['key', 'propertyIRI', 'classIRI', 'iriPrefix', 'assignments'], { key: text(32), parentKey: text(32), propertyIRI: text(4096), classIRI: text(4096), iriPrefix: text(2000),
      assignments: { ...list(8, object(['columnIndex', 'propertyIRI'], { columnIndex: column, propertyIRI: text(4096), valuePolicy: literalPolicy })), minItems: 1 },
      presence: { oneOf: [object(['mode', 'columnIndices'], { mode: { enum: ['any-nonempty', 'all-nonempty'] }, columnIndices: list(8, column) }),
        object(['mode', 'conditions'], { mode: { enum: ['all-conditions', 'any-conditions'] }, conditions: list(4, ref('ModelingConditionDraft')) }),
        object(['mode', 'expression'], { mode: { const: 'expression' }, expression: expression() })] }
    }), editingKey: { ...text(32), description: 'Empty for a new selection or an existing current-history key matching definition.key.' }, ...notes
  }), description: 'Unfinished child form, including identifier prefix, parent, presence and literal rules. Empty strings, -1 choices and invalid finite bounds remain inputs. Context binds current parent/ontology and child history. No removal/approval intent is restored.' },
  ChildRelationDraftData: { ...object(['definition', 'editingKey', 'actor', 'rationale'], {
    definition: object(['key', 'propertyIRI', 'reference'], { key: text(32), sourceKey: text(32), targetKey: text(32), propertyIRI: text(4096), referencePolicy,
      reference: { oneOf: [object(['mode'], { mode: { const: 'same-row' } }), object(['mode', 'columnIndices'], { mode: { const: 'columns' }, columnIndices: list(4, column) })] }
    }), editingKey: { ...text(32), description: 'Empty or an existing key matching definition.key.' }, ...notes
  }), description: 'Unfinished same-dataset primary/child relationship form and reference rules. Context uses the existing options revision over validated child/ancestor models, source and relationship history. Restore invalidates assessments and requires a fresh preview and individual decision.' }
};
