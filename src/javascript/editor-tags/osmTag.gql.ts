import { graphql, type VariablesOf } from "gql.tada";
import type { Result } from "../gqlResult.ts";

// The og:type tag of the node names the og:type of its mapping, and the vocabulary lists the properties of each og:type.
export const TAG_PROPERTIES_QUERY = graphql(`
  query openGraphSchemaOrgMetadataTagProperties($uuid: String!, $language: String!) {
    jcr {
      nodeById(uuid: $uuid) {
        openGraphTags(language: $language) {
          property
          content
        }
      }
    }
    openGraphVocabulary {
      ogTypes {
        name
        properties {
          name
          kind
        }
      }
    }
  }
`);

export type TagPropertiesData = Result<typeof TAG_PROPERTIES_QUERY>;

export type TagPropertiesVariables = VariablesOf<typeof TAG_PROPERTIES_QUERY>;

export type VocabularyProperty = TagPropertiesData["openGraphVocabulary"]["ogTypes"][number]["properties"][number];

export type OgKind = VocabularyProperty["kind"];

// The @type of the JSON-LD of the node names the schema.org type of its mapping, and the vocabulary lists the
// properties of each schema.org type.
export const SCHEMA_PROPERTIES_QUERY = graphql(`
  query openGraphSchemaOrgMetadataSchemaProperties($uuid: String!, $language: String!) {
    jcr {
      nodeById(uuid: $uuid) {
        schemaOrgJsonLd(language: $language)
      }
    }
    openGraphVocabulary {
      schemaTypes {
        name
        properties {
          name
          kind
        }
      }
    }
  }
`);

export type SchemaPropertiesData = Result<typeof SCHEMA_PROPERTIES_QUERY>;
