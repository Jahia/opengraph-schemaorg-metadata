# Deployment View

## Infrastructure Level 1

```mermaid
flowchart LR
    browser["Browser"]
    subgraph node["Jahia 8.2 server, one or more cluster nodes"]
        jcontent["jContent 3.8.1 on app-shell 4.0"]
        gql["graphql-dxm-provider"]
        bundle["opengraph-schemaorg-metadata.jar"]
    end
    jcr[("JCR repository")]
    browser -- "HTTP: pages, GraphQL, remoteEntry.js" --> node
    bundle -- "remoteEntry.js and the UI chunks" --> jcontent
    bundle -- "GraphQL extensions" --> gql
    node -- "JCR API" --> jcr
```

| Element | Content |
|---|---|
| `opengraph-schemaorg-metadata-<version>.jar` | The OSGi bundle: the Java classes, the CND, the forms files, the import files, the resource bundles and the UI under `javascript/apps/`. |
| Jahia server | Jahia 8.2 with the modules `default`, `graphql-dxm-provider`, `jcontent` 3.8.1 and `app-shell` 4.0. |
| Cluster | `MappingCacheListener` implements `ExternalEventListener`, so it receives a change from any cluster node. Each node then clears its cache of the mappings and flushes its cached pages of the site. |
| Site | The module must be active on a site. The render filter and the admin route check it. |

## Infrastructure Level 2

### Build of the bundle

`mvn -s .github/maven.settings.xml clean install` runs `frontend-maven-plugin`. The plugin installs Node `v22.14.0` and
runs `yarn install` and `yarn build`. The build first types the GraphQL queries of the UI from the committed
GraphQL schema, and stops on a query that the schema does not accept. Vite writes the UI to `src/main/resources/javascript/apps/`, and
`maven-bundle-plugin` builds the bundle with the Declarative Services annotations. The profile `dev` runs
`yarn build:dev` instead.

### Test environment

[`tests/docker-compose.yml`](../../tests/docker-compose.yml) starts a Jahia container and a Cypress container. The
provisioning manifests install `grid` 8.1.0 and `news` 3.4.0, then every `*-SNAPSHOT.jar` of `artifacts/`. The workflow
[`on-code-change.yml`](../../.github/workflows/on-code-change.yml) runs the build, the static analysis, the format check of
the files that the pull request adds, the integration tests and the Sonar analysis on each pull request.
