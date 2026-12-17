// Use the same per-file access guard as core manifest readers and writers.
export { writeAtomicJson as writeDurableJson, retryAtomicReplacement } from '@sodpub/core';
