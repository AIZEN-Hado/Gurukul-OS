import type { FunctionReturnType } from "convex/server";
import type { api } from "#convex/_generated/api.js";

export type Batch = FunctionReturnType<typeof api.batches.queries.get>;
