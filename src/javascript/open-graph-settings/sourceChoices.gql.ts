import { graphql, type VariablesOf } from "gql.tada";
import type { Result } from "../gqlResult.ts";

export const SOURCE_CHOICES_QUERY = graphql(`
  query openGraphSchemaOrgMetadataSourceChoices($path: String!, $nodeType: String!, $language: String!) {
    jcr {
      nodeByPath(path: $path) {
        openGraphSourceChoices(nodeType: $nodeType, language: $language) {
          property
          choices {
            value
            label
          }
        }
      }
    }
  }
`);

export type SourceChoicesData = Result<typeof SOURCE_CHOICES_QUERY>;

export type SourceChoicesVariables = VariablesOf<typeof SOURCE_CHOICES_QUERY>;
