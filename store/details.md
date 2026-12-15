## The parts of the module

- **Mapping screen**: the screen **Open Graph & schema.org**, in the SEO group of the Additional
  accordion of jContent. It maps a content type to an Open Graph type and to a schema.org type.
- **Render filter**: a filter that writes the `og:*` meta tags of the mapping in the head of each
  page. When the mapping names a schema.org type, the filter also writes one
  `application/ld+json` script block of that type.
- **Content Editor fieldsets**: the read-only values and the overrides of each vocabulary, in the
  SEO section of the Content Editor.

## Set a mapping

A site administrator or an editor in chief sets the mappings of a site.

1. In jContent, open **Additional**, then **Open Graph & schema.org** in the group **SEO**.
2. Click **Add a mapping**.
3. In **Content type or mixin**, choose the type of the contents, such as **News entry**.
4. In **Template**, keep **All templates**, or choose one template of the content type. A page
   has the page templates of the site, and a full-page content, such as a news entry, has the
   content templates made for its type. The field is read-only until you choose a content type,
   and for a mixin.
5. Switch on **Open Graph**. For each Open Graph property, choose the property of the content
   that fills it.
6. In **og:type**, choose the type of the contents, such as `article`. Then fill the properties
   of that type.
7. Switch on **schema.org**. In **schema.org type**, choose a type, then fill its properties.
8. Click **Save**.

### The mapping form

The form of a mapping has one switch for each vocabulary. Both are off for a new mapping.

- **Open Graph**: the properties of every og:type, such as `og:title`, then the og:type,
  `website` by default, then the properties of that og:type, such as `article:published_time`.
  When the switch is off, the module writes no `og:*` tag and no `twitter:card` for the contents
  of the mapping, and it ignores the custom tags of an editor. The Content Editor then says that
  Open Graph is off, and a social network shows no rich card.
- **schema.org**: the schema.org type, then the properties of that type.

A mapping with both switches off writes nothing. So a template mapping can stop the module on a
template that writes its own tags.

Several fields can use the same source property, such as `jcr:title` for `og:title` and for
`headline`. The module never fills an empty field of one vocabulary from the other.

### What a mapping can map

- **Content types:** `jnt:page`, each type that inherits `jmix:mainResource`, and each mixin that
  extends one of them with `extends=`. The list shows only the types of the modules of the site.
- **Open Graph types:** `website`, `article`, `book`, `profile`, `music.song`, `music.album`,
  `music.playlist`, `music.radio_station`, `video.movie`, `video.episode`, `video.tv_show` and
  `video.other`.
- **schema.org types:** `Article`, `NewsArticle`, `BlogPosting`, `WebPage`, `ProfilePage`,
  `Product`, `Event`, `Recipe` and `VideoObject`. The administrator maps content properties to
  the properties of the type, such as `headline`, `datePublished` or `author.name`. A property
  with a dot, such as `author.name`, fills a nested entity, such as the `Person` of the author.
- **Source properties:** a field offers only the properties whose values fit it. For example,
  `og:image` offers the image fields of the type, and `article:published_time` offers its date
  fields.

### Values that the module sets

The module sets these values itself, so the form does not show them:

- `og:type`, `og:url`, `og:site_name`, `og:locale` and `og:locale:alternate`.
- The type, the width and the height of the image of `og:image`.
- `twitter:card`: `summary_large_image` when the page has an image, and `summary` otherwise.
- The schema.org `url` of the content.

When no field fills `og:title`, the tag takes the title of the content. The first property of a
schema.org type, such as `headline`, also takes the title of the content when no field fills it.

### The mapping that applies to a content

One mapping applies to a content. The module chooses it in this order:

1. A mapping for the template of the content. A template mapping applies only to the contents of
   its type that use its template, such as the pages with the template `event`, or the news
   entries that the content template `news-detail` renders.
2. A mapping of a mixin of the content.
3. The mapping of its type, then the mapping of its closest parent type.

## What the module writes in a page

The render filter writes the tags in live mode and in preview mode, and not in edit mode.

- In live mode, the HTML cache of Jahia keeps the page with its tags. A change of a mapping
  flushes the cached pages of its site, so it applies to the live pages at once, with no
  publication.
- A preview page gets the live URLs of its tags, such as `og:url` and `og:image`. So it shows
  what the live page shows once published.

### Templates that write their own tags

A template can write its own Open Graph tags, as the layout of the luxe template set does. When a
mapping applies to a page, the render filter removes the template tag of each property that the
module writes, such as `og:type`. Then it adds its own tags before the end of the head of the
page. The log reports the first replacement of each property on each site.

The render filter does not read the schema.org values of a template. A template that writes its
own JSON-LD block therefore gives a page with two blocks. A template mapping with schema.org off
stops the module on such a template.

## In the Content Editor

The **SEO** section of the Content Editor shows four fieldsets for a content that a mapping
applies to. Each vocabulary shows its values first, then the switch that overrides them.

The values are those of the edit workspace in the language of the editor, and not those of the
live page. The Open Graph tags follow a mapped text field while the editor types. The other
values show the saved content, so they change after a save.

### Open Graph

The table lists the Open Graph tags of the content. Below it, the share card shows the content as
Facebook, LinkedIn and X show a link to it.

### Override Open Graph tags

Switch on **Override Open Graph tags** to replace a mapped value for this content. The fieldset
offers one custom tag for each Open Graph property of the og:type of the mapping. Choose an Open
Graph property, then type its value, or pick an image for an image property. A custom tag
replaces the mapped values of its property.

The Content Editor refuses to save a custom Open Graph tag with a date that is not valid. It also
refuses a URL that is not absolute, such as `videos/summer.mp4`.

### schema.org

The JSON-LD block of the content shows as formatted JSON. A link to a content or to a file shows
as "Live URL of" followed by its path, because its live URL depends on the host name of the site.

### Override schema.org properties

**Override schema.org properties** works the same way, with one custom property for each
schema.org property of the type of the mapping, such as `author.name`. A custom property replaces
the mapped values of its property, or adds a property that the mapping does not fill. A property
with several values, such as `author.name`, takes each value of the editor. Another property
takes the first valid value.

### When a vocabulary is off

When a vocabulary is off in the mapping, its values fieldset says so, and its override fieldset
does not show. When no mapping applies to the content, or when both vocabularies are off, the
Content Editor shows none of the four fieldsets.

## Permissions

The module adds the permission `openGraphSchemaOrgMetadataManage` under the permission group
`site-admin`. The role `site-administrator` holds `site-admin`, and the module grants the
permission to the role `editor-in-chief`.

A user without this permission does not see the mapping screen. The permission binds the mapping
nodes themselves, and not only the screen and the GraphQL fields of the module. So this user
cannot create a mapping or change its values through any API, such as the generic node mutations
of GraphQL that the Content Editor uses.

An editor needs no extra permission to see the values or to override them in the Content Editor.

## Limits

- The module writes no site-wide schema.org type, such as `WebSite`, `Organization` or
  `BreadcrumbList`.
- Jahia offers no check on the removal or the move of a node. So a user who can write the site
  can still remove a mapping without `openGraphSchemaOrgMetadataManage`.

## Documentation

- [`docs/store/README.md`](https://github.com/Jahia/opengraph-schemaorg-metadata/blob/feat/store-data/docs/store/README.md)
  describes the module for site administrators and editors, with screenshots.
- [`docs/architecture/`](https://github.com/Jahia/opengraph-schemaorg-metadata/blob/feat/store-data/docs/architecture/README.md)
  describes the architecture of the module for developers: its building blocks, its runtime
  scenarios and its concepts.
