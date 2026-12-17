package org.jahia.pm.modules.opengraphschemaorgmetadata.render;

import org.owasp.encoder.Encode;

import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Writes the Open Graph meta tags, finds where they go in the HTML of a page, and removes the meta tags that a
 * template wrote for the same properties.
 */
final class HeadWriter {

    private static final Pattern HEAD_END = Pattern.compile("</head\\s*>", Pattern.CASE_INSENSITIVE);
    // A quoted attribute value can hold a '>'. The possessive quantifiers keep an unclosed quote from backtracking.
    private static final Pattern META = Pattern.compile("<meta\\b(?:[^>\"']++|\"[^\"]*+\"|'[^']*+')*+>",
            Pattern.CASE_INSENSITIVE);
    private static final Pattern ATTRIBUTE = Pattern.compile(
            "([^\\s=/>\"']+)(?:\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s\"'>]+)))?");
    private static final String META_START = "<meta";
    private static final String TWITTER_PREFIX = "twitter:";

    private HeadWriter() {
    }

    /**
     * @return the index of the first {@code </head>} tag in any letter case, or -1 when the HTML has none
     */
    static int headEnd(String html) {
        Matcher matcher = HEAD_END.matcher(html);
        return matcher.find() ? matcher.start() : -1;
    }

    /**
     * X documents its {@code twitter:*} tags with the attribute {@code name}, and Open Graph uses {@code property}.
     *
     * @return one meta tag on its own line, with both attribute values encoded for a double-quoted attribute
     */
    static String meta(String property, String content) {
        String attribute = property.startsWith(TWITTER_PREFIX) ? "name" : "property";
        return "<meta " + attribute + "=\"" + Encode.forHtmlAttribute(property) + "\" content=\""
                + Encode.forHtmlAttribute(content) + "\"/>\n";
    }

    /**
     * Removes each meta tag of one of the properties, such as the {@code og:type} that a template writes for every
     * page. It also removes the tag of a structured property of one of them, such as {@code og:image:width} for
     * {@code og:image}, because a structured property describes the root value before it. A tag names its property
     * with the attribute {@code property}, else with {@code name}, in any letter case.
     *
     * @param properties the properties to remove, in lower case
     * @param removed    receives the property of each removed tag
     * @return the HTML without these tags, or the same HTML when it has none
     */
    static String withoutMeta(String html, Set<String> properties, Set<String> removed) {
        Matcher meta = META.matcher(html);
        StringBuilder result = null;
        int start = 0;
        while (meta.find()) {
            String property = metaProperty(meta.group());
            if (property != null && isOrDescribes(property, properties)) {
                if (result == null) {
                    result = new StringBuilder(html.length());
                }
                result.append(html, start, meta.start());
                start = meta.end();
                removed.add(property);
            }
        }
        return result == null ? html : result.append(html, start, html.length()).toString();
    }

    /**
     * @return true when the property is one of the properties, or when the name before one of its colons is, such as
     * {@code og:image} for {@code og:image:width}
     */
    private static boolean isOrDescribes(String property, Set<String> properties) {
        String name = property;
        while (true) {
            if (properties.contains(name)) {
                return true;
            }
            int separator = name.lastIndexOf(':');
            if (separator <= 0) {
                return false;
            }
            name = name.substring(0, separator);
        }
    }

    /**
     * @param tag a meta tag, from {@code <meta} to {@code >}
     * @return the value of its attribute {@code property}, else of its attribute {@code name}, in lower case, or null
     */
    private static String metaProperty(String tag) {
        Matcher attribute = ATTRIBUTE.matcher(tag).region(META_START.length(), tag.length() - 1);
        String name = null;
        while (attribute.find()) {
            String attributeName = attribute.group(1).toLowerCase(Locale.ROOT);
            String value = firstNonNull(attribute.group(2), attribute.group(3), attribute.group(4));
            if (value == null) {
                continue;
            }
            if ("property".equals(attributeName)) {
                return value.trim().toLowerCase(Locale.ROOT);
            }
            if ("name".equals(attributeName) && name == null) {
                name = value.trim().toLowerCase(Locale.ROOT);
            }
        }
        return name;
    }

    private static String firstNonNull(String... values) {
        for (String value : values) {
            if (value != null) {
                return value;
            }
        }
        return null;
    }
}
