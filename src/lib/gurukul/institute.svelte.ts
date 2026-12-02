// The institute every page under /i/[instituteId] works in. The layout loads it once; pages read it
// here instead of querying it again.
import { getContext, setContext } from "svelte";
import type { FunctionReturnType } from "convex/server";
import type { api } from "#convex/_generated/api.js";
import type { Id } from "#convex/_generated/dataModel.js";

export type Institute = FunctionReturnType<typeof api.institutes.queries.get>;
export type Role = Institute["myRoles"][number];

type InstituteContext = { readonly id: Id<"institutes">; readonly data: Institute | undefined };

const KEY = Symbol("institute");

export const setInstitute = (value: InstituteContext) => setContext(KEY, value);
export const useInstitute = () => getContext<InstituteContext>(KEY);

/** UX only: the Convex functions check roles again. */
export const hasRole = (data: Institute | undefined, ...roles: Role[]) =>
  !!data && data.myRoles.some((r) => roles.includes(r));
