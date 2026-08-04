/* eslint-disable */
import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";
import type * as searches from "../searches.js";

declare const fullApi: ApiFromModules<{
  searches: typeof searches;
}>;
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "query" | "mutation" | "action">
>;
