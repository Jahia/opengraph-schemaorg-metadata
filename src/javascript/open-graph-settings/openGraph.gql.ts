import { graphql, type VariablesOf } from "gql.tada";
import type { Result } from "../gqlResult.ts";

export const SCREEN_QUERY = graphql(`
  query openGraphSchemaOrgMetadataScreen($path: String!, $language: String!) {
    jcr {
      nodeByPath(path: $path) {
        openGraphMappings {
          uuid
          nodeType
          nodeTypeDisplayName(language: $language)
          templateName
          ogType
          properties {
            ogProperty
            sourceProperty
          }
          schemaType
          schemaProperties {
            schemaProperty
            sourceProperty
          }
        }
      }
    }
  }
`);

export type ScreenData = Result<typeof SCREEN_QUERY>;

export type ScreenVariables = VariablesOf<typeof SCREEN_QUERY>;

export type TypeMapping = NonNullable<NonNullable<NonNullable<ScreenData["jcr"]>["nodeByPath"]>["openGraphMappings"]>[number];

export const CREATE_SETTINGS = graphql(`
  mutation openGraphSchemaOrgMetadataCreateSettings($path: String!) {
    jcr {
      mutateNode(pathOrId: $path) {
        createOpenGraphSettings
      }
    }
  }
`);

export type CreateSettingsData = Result<typeof CREATE_SETTINGS>;

export type CreateSettingsVariables = VariablesOf<typeof CREATE_SETTINGS>;

export const DELETE_MAPPING = graphql(`
  mutation openGraphSchemaOrgMetadataDeleteMapping($path: String!, $nodeType: String!, $templateName: String) {
    jcr {
      mutateNode(pathOrId: $path) {
        deleteOpenGraphMapping(nodeType: $nodeType, templateName: $templateName)
      }
    }
  }
`);

export type DeleteMappingData = Result<typeof DELETE_MAPPING>;

export type DeleteMappingVariables = VariablesOf<typeof DELETE_MAPPING>;

export const errorMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error));
