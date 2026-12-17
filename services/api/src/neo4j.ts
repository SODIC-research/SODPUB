import { readFile } from "node:fs/promises";
import neo4j from "neo4j-driver";

export type Neo4jImportResult = {
  configured: boolean;
  executedStatements: number;
  skippedStatements: number;
  statementResults?: Array<{ statementIndex: number; keys: string[]; records: number }>;
};

const splitCypherStatements = (cypher: string) => cypher
  .split(/;\s*(?:\r?\n|$)/)
  .map((statement) => statement.trim())
  .filter(Boolean);

export const isNeo4jConfigured = () => Boolean(process.env.NEO4J_URI && process.env.NEO4J_USER && process.env.NEO4J_PASSWORD);

export const importCypherFile = async (filePath: string): Promise<Neo4jImportResult> => {
  const uri = process.env.NEO4J_URI;
  const user = process.env.NEO4J_USER;
  const password = process.env.NEO4J_PASSWORD;
  if (!uri || !user || !password) {
    return { configured: false, executedStatements: 0, skippedStatements: 0, statementResults: [] };
  }

  const cypher = await readFile(filePath, "utf-8");
  const statements = splitCypherStatements(cypher);
  const driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
  const session = driver.session();
  let executedStatements = 0;
  const statementResults: Neo4jImportResult["statementResults"] = [];

  try {
    for (const [index, statement] of statements.entries()) {
      const result = await session.run(statement);
      executedStatements += 1;
      statementResults.push({
        statementIndex: index,
        keys: result.records[0]?.keys.map((key) => String(key)) ?? [],
        records: result.records.length
      });
    }
  } finally {
    await session.close();
    await driver.close();
  }

  return {
    configured: true,
    executedStatements,
    skippedStatements: statements.length - executedStatements,
    statementResults
  };
};

export const runCypherSmokeQueries = async (filePath: string) => {
  const uri = process.env.NEO4J_URI;
  const user = process.env.NEO4J_USER;
  const password = process.env.NEO4J_PASSWORD;
  if (!uri || !user || !password) {
    return { configured: false, passed: false, executedQueries: 0, results: [] };
  }

  const cypher = await readFile(filePath, "utf-8");
  const statements = splitCypherStatements(cypher);
  const driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
  const session = driver.session();
  const results: Array<{ queryIndex: number; keys: string[]; records: number; firstRecord: Record<string, unknown> | null }> = [];

  try {
    for (const [index, statement] of statements.entries()) {
      const result = await session.run(statement);
      const keys = result.records[0]?.keys.map((key) => String(key)) ?? [];
      const firstRecord = result.records[0]
        ? Object.fromEntries(keys.map((key) => {
            const value = result.records[0].get(key);
            return [key, typeof value?.toNumber === "function" ? value.toNumber() : value];
          }))
        : null;
      results.push({ queryIndex: index, keys, records: result.records.length, firstRecord });
    }
  } finally {
    await session.close();
    await driver.close();
  }

  return {
    configured: true,
    passed: results.length === statements.length && results.every((result) => result.records > 0 || result.firstRecord !== null),
    executedQueries: results.length,
    results
  };
};
