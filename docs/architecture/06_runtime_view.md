# Runtime View

## Tags in the head of a page

```mermaid
sequenceDiagram
    participant Crawler
    participant Chain as Render chain
    participant Filter as OpenGraphFilter
    participant Service as OpenGraphService
    participant JCR
    Crawler->>Chain: GET a live page
    alt the HTML cache holds the page
        Chain-->>Crawler: page from the HTML cache, with its tags
    else the HTML cache does not hold the page
        Chain->>Filter: HTML of the template, inside CacheFilter
        Filter->>Filter: find the first </head>
        Filter->>Filter: add the site node and the settings path to the dependencies of the page
        Filter->>Service: resolve(main resource, locale)
        Service->>JCR: read the mappings on a miss of the mapping cache
        Service-->>Filter: Open Graph tags, with a node for each URL
        Filter->>Service: resolveSchemaOrg(main resource, locale)
        Service-->>Filter: schema.org entity, with a node for each URL
        Filter->>Filter: build each absolute URL, encode each value, add each node to the dependencies of the page
        Filter->>Filter: remove the meta tags of the template for the same properties
        Filter-->>Chain: HTML with the meta tags and the JSON-LD block before </head>
        Chain->>Chain: CacheFilter stores the page and its dependencies
        Chain-->>Crawler: page
    end
```

The filter runs at priority 17, so `CacheFilter`, at 16.5, stores its output. The HTML cache applies in live mode only,
so a preview page runs the filter on each request. The input of the filter is the HTML of the template. In that HTML,
a fragment that the template renders apart, such as an area, is a placeholder.

The filter applies to the `page` configuration, in live mode and in preview mode, for the `html` template type, and not
to an Ajax request. Its condition `ModuleOnSiteCondition` requires the module on the site of the request. When the HTML has no `</head>`,
or when no mapping applies, the filter returns the HTML unchanged. A `RepositoryException` writes a warning to the log
and leaves the page unchanged. In live mode, the HTML cache then keeps the page without tags until a flush of the
page.

Before it adds its tags, the filter removes each meta tag of the head whose `property`, or else `name`, is a property
of its tags. It also removes a structured property of one of them, such as `og:image:width` for `og:image`. A template
tag of another property stays. The log reports the first replacement of each property on each site at the level INFO, and
each replacement at the level DEBUG.

`OpenGraphFilter.absoluteUrl` builds the absolute URL of a node in the live workspace, in both modes, so a preview page
gives the URLs of the live page:

- A file gives the HTTP path of its provider, `/live`, then its escaped path, the form of `JCRNodeWrapper.getUrl`.
- A page or a main resource gives its URL under `/cms/render/live/<language>`, after the outbound rules of
  `UrlRewriteService`, so the URL holds a vanity URL.
- A relative URL takes the server of the render context as its prefix.

## Creation of a mapping

```mermaid
sequenceDiagram
    actor Admin as Site administrator
    participant Screen as Mapping screen
    participant API as GraphQL API
    participant CE as Content Editor
    participant Handler as osmSourceChoices
    participant Lists as Choice lists
    participant Guard as MappingWriteGuard
    participant Listener as MappingCacheListener
    participant Service as OpenGraphService
    Admin->>Screen: Add a mapping
    Screen->>API: createOpenGraphSettings
    API-->>Screen: path of the settings node
    Screen->>CE: CE_API.create(path, osmnt:typeMapping)
    CE->>Lists: values of osm:nodeType, osm:templateName, osm:og_*, osm:schema_*
    Lists-->>CE: choices, with addMixin for an og:type or a schema.org type, and no source property
    Admin->>CE: choose the content type
    CE->>Handler: onChange of osm:nodeType
    Handler->>API: openGraphSourceChoices(content type)
    API-->>Handler: the choices of each osm:og_* and osm:schema_* field
    Handler->>CE: valueConstraints of the source fields, then onSectionsUpdate
    CE->>Lists: fieldConstraints of osm:templateName, which depends on osm:nodeType
    Lists-->>CE: templates of the content type
    Admin->>CE: Save
    CE->>API: generic node mutations of graphql-dxm-provider
    API->>Guard: the JCR session calls beforeSetValue on each osm:* property
    Guard-->>API: no exception when the user holds the permission
    API-->>CE: saved node
    Listener->>Service: clearMappings(site path), on the JCR event of the settings node
    Listener->>Listener: flush the cached pages that depend on the settings path
    CE-->>Screen: onClosedCallback
    Screen->>API: openGraphMappings
```

`SourcePropertiesInitializer` lists the source properties of the stored content type of the mapping, so the source
fields of a new mapping open empty, and those of an existing mapping open with their choices. The source fields declare
no `dependentProperties`: the Content Editor sends one `fieldConstraints` query for each field that depends on another
when the form opens, and its query of the publication info, which enables Save, waits behind them
([opengraph-schemaorg-metadata#66](https://github.com/Jahia/opengraph-schemaorg-metadata/issues/66)). Instead,
[`init.tsx`](../../src/javascript/init.tsx) registers the handler `osmSourceChoices` of `selectorType.onChange`, which
loads [`sourceChoices.ts`](../../src/javascript/open-graph-settings/sourceChoices.ts) when `osm:nodeType` changes. When
the content type differs from the one whose source properties the lists hold, the handler sends one query
`openGraphSourceChoices` and writes the choices into every source field, the fields of the dynamic fieldsets included.
The form of an existing mapping offers its own content type only, so it sends no query. `SourceChoices` filters the
source properties of a field for the choice list and for `openGraphSourceChoices`, so both offer the same choices.

The Content Editor saves the mapping through the generic mutations, so this scenario does not call
`saveOpenGraphMapping` and its validation. The choice lists call the same methods of the service as that validation, so
each list offers only the values that the validation accepts. `ContentTypesInitializer` and `TemplatesInitializer`
leave out a content type and a template that a mapping of the site already uses. In the form of an existing mapping,
they list its own value only.

`osm:templateName` depends on `osm:nodeType`, so the Content Editor asks `TemplatesInitializer` for the templates again
when the content type changes. The forms file of `osmnt:typeMapping` gives the field the selector type
`OsmTemplateChoicelist` of [`TemplateField.tsx`](../../src/javascript/open-graph-settings/TemplateField.tsx). It shows the
choice list of the Content Editor, read-only while the list offers one value or none: before the form has a content
type, for a mixin, and in the form of an existing mapping. A list of one value sets that value, because the choice list
empties a value that it no longer offers. The name of the selector type holds `Choicelist`, because the Content Editor
checks a value against the values of such a selector type, and reads the values of any other selector type as patterns:
the value `*` of every template is not a valid pattern.

## Values of a content in the Content Editor

```mermaid
sequenceDiagram
    actor Editor
    participant CE as Content Editor
    participant Preview as OgPreview and SchemaPreview
    participant API as GraphQL API
    participant Service as OpenGraphService
    Editor->>CE: open a content
    CE->>Preview: render osm:ogPreview and osm:schemaPreview
    Preview->>API: openGraphTags, schemaOrgJsonLd, site.serverName
    API->>Service: resolve and resolveSchemaOrg in the edit workspace
    Service-->>API: tags and entity
    API-->>Preview: values
    Preview->>CE: hide the fieldsets that do not apply
    Editor->>CE: type in a mapped text field
    Preview->>Preview: copy the text of the field into its tag
    Editor->>CE: Save
    Preview->>API: same query, when the form turns clean
```

A tag whose `sourceProperty` names a single-valued text field shows the text of that field as the editor types.
`plainText.ts` removes the markup of a rich text with the same steps as `OgValues.plainText` on the server. Another
change shows the hint "Save to see the updated Open Graph values", and the values change after the save.

## Selection of the mapping of a content

`OpenGraphService.findMapping` selects one mapping for a node:

1. The template mappings whose template is the template of the node, then the mappings of every template.
2. In each group, a mapping of a mixin of the node or of a supertype of that mixin, in the order of the list.
3. Then the mapping of the primary type of the node.
4. Then the mapping of the closest supertype of the primary type.

The first match wins. When the mapping has no og:type, `resolve` returns no tag. When it has no schema.org type,
`resolveSchemaOrg` returns an empty entity.

The template of a page, or of a content with `j:templateName`, is the value of that property. A main resource without it
has the content template that Jahia resolves for it: the default template of the highest priority among the templates
that apply to its type, or the template that the URL names. `findMapping` asks `RenderService.resolveTemplate` for it,
and only when a template mapping exists for the type of the node. The filter gives the render of the page, so the
template is the one of that page. Outside a render, such as in the Content Editor, the template is the one of the
default URL of the node in live.

The choice list of `j:templateName` gives a main resource every content template with no `j:applyOn` too, such as the
settings screens of jExperience. Jahia renders a main resource with such a template only when the URL names it, so
`OpenGraphService.getTemplates` keeps, for a main resource without `j:templateName`, the content templates whose
`j:applyOn` names its type or a supertype, and the templates that have no node, which a JavaScript module declares for
the type. A page, and a content with `j:templateName`, keep the list of their own template field.
