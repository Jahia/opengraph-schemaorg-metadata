import type { ResultOf } from "gql.tada";

// graphql-java declares each Java list as [T], with nullable items, and the resolvers of the module never put null in a list.
type NonNullItems<T> = T extends (infer U)[]
  ? NonNullItems<NonNullable<U>>[]
  : T extends object
    ? { [K in keyof T]: NonNullItems<T[K]> }
    : T;

/** The result of a query of the module, with no null item in a list. */
export type Result<Document> = NonNullItems<ResultOf<Document>>;
