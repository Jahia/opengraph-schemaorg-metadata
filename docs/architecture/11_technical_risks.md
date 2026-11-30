# Risks and Technical Debts

1. A user who can write a site can remove or move a mapping without `openGraphSchemaOrgMetadataManage`, because Jahia
   calls no property interceptor for these operations.
2. The UI depends on the runtime plugin `appShellRemotes.ts`. A version change of `vite`,
   `@jahia/vite-federation-plugin` or `@module-federation/vite` needs the Cypress suite on app-shell 4, and
   `package.json` pins the three together.
3. `OsmTag` registers the check of its field through the `form` prop that the `FastField` of the Content Editor gives
   each selector. jContent does not document this prop, so a change of jContent can remove the check before the save.
   The check of the service stays.
4. The handler `osmSourceChoices` fills the source fields of a mapping through the registry type
   `selectorType.onChange`, and writes the `valueConstraints` of the fields of its context. jContent does not document
   this registry type, nor the `sections`, `onSectionsUpdate`, `formik` and `client` of the context. A change of jContent
   can stop the handler: the source fields of a new mapping then stay empty, and the form of an existing mapping keeps
   the choices of `SourcePropertiesInitializer`.
5. `OpenGraphService` holds the storage, the validation, the selection and the Open Graph resolution in one class of
   about 1,350 lines.
6. The cache key of a page holds the site and not the host name. When a site answers on several host names, a cached
   page carries the host of the request that filled the cache. That host is in the absolute URLs of `og:url`,
   `og:image` and the JSON-LD block.
7. The render filter reads the HTML of the template inside the HTML cache, where a fragment that the template renders
   apart is a placeholder. A meta tag that such a fragment writes, such as a component in the head, stays beside the
   tag of the mapping.
