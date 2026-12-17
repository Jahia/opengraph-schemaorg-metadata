package org.jahia.pm.modules.opengraphschemaorgmetadata.render;

import org.junit.jupiter.api.Test;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;

class HeadWriterTest {

    @Test
    void headEndFindsTheFirstClosingHeadInAnyCase() {
        String html = "<html><HEAD><title>t</title></Head >\n<body><pre></head></pre></body></html>";
        assertEquals(html.indexOf("</Head >"), HeadWriter.headEnd(html));
    }

    @Test
    void headEndIsMinusOneWithoutAHead() {
        assertEquals(-1, HeadWriter.headEnd("<div class=\"news\">fragment</div>"));
    }

    @Test
    void metaEncodesTheContentForAnAttribute() {
        assertEquals("<meta property=\"og:title\" content=\"Tom &#34;Jerry&#34; &lt;script>alert(1)&lt;/script> &amp; co\"/>\n",
                HeadWriter.meta("og:title", "Tom \"Jerry\" <script>alert(1)</script> & co"));
    }

    @Test
    void metaWritesATwitterTagWithTheAttributeName() {
        assertEquals("<meta name=\"twitter:card\" content=\"summary_large_image\"/>\n",
                HeadWriter.meta("twitter:card", "summary_large_image"));
    }

    @Test
    void withoutMetaRemovesTheTagsOfTheWrittenPropertiesAndKeepsTheOthers() {
        String head = "<head><title>Luxe Asia</title><meta property=\"og:title\" content=\"Luxe Asia | Luxe\"/>"
                + "<meta property=\"og:type\" content=\"website\"/><meta name=\"description\" content=\"Asia\"/>"
                + "<meta property=\"og:description\" content=\"Asia\"/><meta name=\"twitter:card\" content=\"summary\">";
        Set<String> removed = new TreeSet<>();
        String result = HeadWriter.withoutMeta(head, Set.of("og:title", "og:type", "twitter:card"), removed);
        assertEquals("<head><title>Luxe Asia</title><meta name=\"description\" content=\"Asia\"/>"
                + "<meta property=\"og:description\" content=\"Asia\"/>", result);
        assertEquals(new TreeSet<>(List.of("og:title", "og:type", "twitter:card")), removed);
    }

    @Test
    void withoutMetaRemovesTheStructuredPropertiesOfAWrittenRoot() {
        String head = "<meta property=\"og:image\" content=\"a.png\"><meta property=\"og:image:width\" content=\"1728px\">"
                + "<meta property=\"og:imagery\" content=\"kept\">";
        Set<String> removed = new TreeSet<>();
        assertEquals("<meta property=\"og:imagery\" content=\"kept\">",
                HeadWriter.withoutMeta(head, Set.of("og:image"), removed));
        assertEquals(new TreeSet<>(List.of("og:image", "og:image:width")), removed);
    }

    @Test
    void withoutMetaReadsAnyAttributeOrderQuoteAndLetterCase() {
        String head = "<META content='website' PROPERTY='OG:TYPE' /><meta content=\"a > b\" property=og:title>"
                + "<meta name=\"description\" property=\"og:description\" content=\"d\">";
        Set<String> removed = new TreeSet<>();
        assertEquals("", HeadWriter.withoutMeta(head, Set.of("og:type", "og:title", "og:description"), removed));
        assertEquals(new TreeSet<>(List.of("og:description", "og:title", "og:type")), removed);
    }

    @Test
    void withoutMetaIgnoresAPropertyInsideAnotherAttributeAndAnotherElement() {
        String head = "<meta content=\"property='og:type'\" name=\"keywords\"><metadata property=\"og:type\"></metadata>"
                + "<link rel=\"og:type\" href=\"x\">";
        Set<String> removed = new HashSet<>();
        assertSame(head, HeadWriter.withoutMeta(head, Set.of("og:type"), removed));
        assertTrue(removed.isEmpty());
    }
}
