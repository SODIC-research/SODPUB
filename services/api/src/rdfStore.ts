import { readFile } from "node:fs/promises";
import path from "node:path";

export type RdfStoreExportResult = {
  configured: boolean;
  dryRun: boolean;
  uploadedGraphs: number;
  graphStoreEndpoint?: string;
};

type RdfStoreGraph = {
  localPath: string;
  namedGraph: string;
  mediaType: string;
};

const getGraphStoreEndpoint = () => process.env.RDF_STORE_GRAPH_STORE_ENDPOINT?.replace(/\/+$/, "");

export const isRdfStoreConfigured = () => Boolean(getGraphStoreEndpoint());

const putGraph = async (graphStoreEndpoint: string, graph: RdfStoreGraph, jobDir: string) => {
  const turtle = await readFile(path.join(jobDir, graph.localPath), "utf-8");
  const url = `${graphStoreEndpoint}?graph=${encodeURIComponent(graph.namedGraph)}`;
  const response = await fetch(url, {
    method: "PUT",
    headers: {
      "Content-Type": graph.mediaType
    },
    body: turtle
  });
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`RDF graph upload failed for ${graph.namedGraph}: ${response.status} ${body}`);
  }
};

export const exportToRdfStore = async (jobDir: string, options?: { dryRun?: boolean }): Promise<RdfStoreExportResult> => {
  const endpoint = getGraphStoreEndpoint();
  const dryRun = options?.dryRun ?? true;
  if (!endpoint) {
    return { configured: false, dryRun, uploadedGraphs: 0 };
  }

  const plan = JSON.parse(await readFile(path.join(jobDir, "rdf-store", "export-plan.json"), "utf-8")) as { graphs?: RdfStoreGraph[] };
  const graphs = plan.graphs ?? [];

  if (dryRun) {
    return {
      configured: true,
      dryRun: true,
      uploadedGraphs: 0,
      graphStoreEndpoint: endpoint
    };
  }

  let uploadedGraphs = 0;
  for (const graph of graphs) {
    await putGraph(endpoint, graph, jobDir);
    uploadedGraphs += 1;
  }

  return {
    configured: true,
    dryRun: false,
    uploadedGraphs,
    graphStoreEndpoint: endpoint
  };
};
