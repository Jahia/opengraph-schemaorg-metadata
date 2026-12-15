Open Graph & Schema.org Metadata writes the Open Graph tags and a schema.org JSON-LD block in the
head of your live pages. The values come from the content that your editors already write, so you
change no template.

A site administrator or an editor in chief maps a content type to an Open Graph type and to a
schema.org type once, in jContent. The module then writes the tags of every content of that type.

## Main features

- A link to a page shows a rich card on Facebook, LinkedIn and X, with its title, description and
  image.
- Search engines read a schema.org block of the type of the content, such as `NewsArticle`,
  `Event` or `Product`.
- A mapping applies to `jnt:page`, to the types that inherit `jmix:mainResource`, and to the
  mixins that extend one of them. A template mapping applies only to the contents that use its
  template.
- A change of a mapping applies to the live pages at once, with no publication.
- Editors see the values of each content in the Content Editor, with a preview of its share card.
- Editors find the same tags in the head of a page in preview mode, with the URLs of the live
  page.
- An editor can replace a value for one content, such as a shorter title for social networks.
- When a template already writes Open Graph tags, the module removes the template tag of each
  property that it writes.

## Requirements

- Jahia 8.2.2.0 or later
- jContent 3.8.1 or later, and app-shell 4
- graphql-dxm-provider

The module must be enabled on each site that needs the tags. It is licensed under the MIT License.
