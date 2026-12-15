## Prerequisites

- Jahia 8.2.2.0 or later.
- jContent 3.8.1 or later, and app-shell 4.
- The modules `default` and `graphql-dxm-provider`.

## Install the module

Install the module from the module management screen of Jahia Administration, or deploy its JAR
file.

Then enable the module on each site that needs the tags. The module writes tags only on the sites
where it is enabled.

## Before first use

### Give the permission

The module adds the permission `openGraphSchemaOrgMetadataManage` under the permission group
`site-admin`. The role `site-administrator` holds `site-admin`, and the module grants the
permission to the role `editor-in-chief`. A user without this permission does not see the mapping
screen. An editor needs no extra permission to see the values or to override them in the Content
Editor.

### Set a first mapping

The module writes nothing for a content that no mapping applies to. A new mapping has both
vocabularies off, so switch on Open Graph, schema.org or both.

1. In jContent, open **Additional**, then **Open Graph & schema.org** in the group **SEO**.
2. Click **Add a mapping**, choose a content type, and fill the form.
3. Click **Save**.

The **Details** tab describes each field of the form.

### Check the templates that write their own tags

The module removes the Open Graph tags of a template for the properties that it writes. It does
not read the schema.org values of a template. When a template writes its own JSON-LD block, give
it a template mapping with schema.org off. Otherwise the page gets two blocks.

## Build from the sources

The Maven settings file reads the Nexus credentials from the variables `NEXUS_USERNAME` and
`NEXUS_PASSWORD`. Run this command at the repository root:

```bash
mvn -s .github/maven.settings.xml clean install
```

The build runs the Vite build of the UI and writes the JAR file to `target/`.
