package org.jahia.pm.modules.opengraphschemaorgmetadata.render;

import org.apache.jackrabbit.util.Text;
import org.jahia.api.Constants;
import org.jahia.bin.Render;
import org.jahia.pm.modules.opengraphschemaorgmetadata.OgTag;
import org.jahia.pm.modules.opengraphschemaorgmetadata.OpenGraphService;
import org.jahia.services.content.JCRNodeWrapper;
import org.jahia.services.content.decorator.JCRSiteNode;
import org.jahia.services.render.RenderContext;
import org.jahia.services.render.Resource;
import org.jahia.services.render.URLGenerator;
import org.jahia.services.render.filter.AbstractFilter;
import org.jahia.services.render.filter.RenderChain;
import org.jahia.services.render.filter.RenderFilter;
import org.jahia.services.seo.urlrewrite.UrlRewriteService;
import org.osgi.service.component.annotations.Activate;
import org.osgi.service.component.annotations.Component;
import org.osgi.service.component.annotations.Reference;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import javax.jcr.RepositoryException;
import javax.servlet.ServletException;
import java.io.IOException;
import java.lang.reflect.InvocationTargetException;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

/**
 * Writes the Open Graph tags of the main resource before the first {@code </head>} tag of a live or a preview page,
 * then its schema.org JSON-LD block when its mapping has a schema.org type. A preview page gets the live URLs, so it
 * shows the tags that the live page shows once published.
 * <p>
 * The filter removes the meta tags that the template wrote for the properties of its own tags, such as the
 * {@code og:type} of a layout that writes {@code website} for every page.
 * <p>
 * The filter runs inside the HTML cache, so a live page that the cache serves holds the tags with no new resolution.
 * Each page depends on the site node and on the settings path of the site, which {@code MappingCacheListener} flushes
 * when a mapping changes, and on each node that a tag or the JSON-LD block points to. Its input is the HTML of the
 * template, where a fragment that the template renders apart is a placeholder: the static assets filter adds the CSS
 * and JavaScript links later. The filter applies only on the sites that have the module.
 */
@Component(service = RenderFilter.class, immediate = true)
public class OpenGraphFilter extends AbstractFilter {

    private static final Logger logger = LoggerFactory.getLogger(OpenGraphFilter.class);
    private static final String MODULE_ID = "opengraph-schemaorg-metadata";
    private static final String FILE_TYPE = "jnt:file";

    /**
     * The site key and the property of each template tag that the log already reported at the level INFO.
     */
    private final Set<String> reportedTemplateTags = ConcurrentHashMap.newKeySet();

    @Reference
    private OpenGraphService openGraphService;

    @Reference
    private UrlRewriteService urlRewriteService;

    @Activate
    public void activate() {
        // Inside the HTML cache: CacheFilter, at 16.5, stores the output of this filter.
        setPriority(17);
        setApplyOnConfigurations("page");
        setApplyOnModes("live,preview");
        setApplyOnTemplateTypes("html");
        setSkipOnAjaxRequest(true);
        addCondition(new ModuleOnSiteCondition());
    }

    @Override
    public String execute(String previousOut, RenderContext renderContext, Resource resource, RenderChain chain) {
        int headEnd = HeadWriter.headEnd(previousOut);
        if (headEnd < 0) {
            return previousOut;
        }
        // A page without tags depends on the settings path too, so that the first mapping of its type flushes it.
        Set<String> dependencies = resource.getDependencies();
        JCRSiteNode site = renderContext.getSite();
        dependencies.add(site.getPath());
        dependencies.add(OpenGraphService.settingsPath(site.getPath()));
        JCRNodeWrapper main = renderContext.getMainResource().getNode();
        StringBuilder tags = new StringBuilder();
        Set<String> written = new HashSet<>();
        try {
            for (OgTag tag : openGraphService.resolve(main, renderContext.getMainResourceLocale(), renderContext)) {
                String content = tag.getContent();
                if (tag.getNode() != null) {
                    dependencies.add(tag.getNode().getCanonicalPath());
                    content = absoluteUrl(tag.getNode(), renderContext);
                }
                if (content != null) {
                    tags.append(HeadWriter.meta(tag.getProperty(), content));
                    written.add(tag.getProperty());
                }
            }
            Map<String, Object> entity = openGraphService.resolveSchemaOrg(main, renderContext.getMainResourceLocale(), renderContext);
            if (!entity.isEmpty()) {
                tags.append(JsonLdWriter.script(withUrls(entity, renderContext, dependencies)));
            }
        } catch (RepositoryException e) {
            logger.warn("Cannot write the Open Graph tags and the JSON-LD of {}, and the HTML cache keeps the page "
                    + "without them until a flush: {}", main.getPath(), e.getMessage());
            logger.debug("Open Graph failure details", e);
            return previousOut;
        }
        if (tags.length() == 0) {
            return previousOut;
        }
        Set<String> replaced = new TreeSet<>();
        String head = HeadWriter.withoutMeta(previousOut.substring(0, headEnd), written, replaced);
        logReplaced(site, main, replaced);
        return head + tags + previousOut.substring(headEnd);
    }

    /**
     * Tells the administrator that the template writes tags that the mapping replaces. The cache keeps the page, so
     * the filter replaces the tags of a page again only after a flush. The level INFO reports each property once for
     * each site, until the module restarts, and the level DEBUG reports each page.
     */
    private void logReplaced(JCRSiteNode site, JCRNodeWrapper main, Set<String> replaced) {
        if (replaced.isEmpty()) {
            return;
        }
        List<String> firstReported = replaced.stream()
                .filter(property -> reportedTemplateTags.add(site.getSiteKey() + " " + property))
                .collect(Collectors.toList());
        if (!firstReported.isEmpty()) {
            logger.info("Site {}: the template of {} writes {}, and the tags of the Open Graph mapping replace them. "
                    + "The level DEBUG of {} reports each page.", site.getSiteKey(), main.getPath(),
                    String.join(", ", firstReported), OpenGraphFilter.class.getName());
        }
        logger.debug("The tags of the Open Graph mapping of {} replace the template tags {}", main.getPath(), replaced);
    }

    /**
     * @param dependencies receives the path of each node of the entity
     * @return a copy of the entity where the absolute URL of each node replaces the node. A node without a URL leaves
     * its property, or its place in a list.
     */
    private Map<String, Object> withUrls(Map<String, ?> entity, RenderContext renderContext, Set<String> dependencies)
            throws RepositoryException {
        Map<String, Object> copy = new LinkedHashMap<>();
        for (Map.Entry<String, ?> property : entity.entrySet()) {
            Object value = withUrl(property.getValue(), renderContext, dependencies);
            if (value != null) {
                copy.put(property.getKey(), value);
            }
        }
        return copy;
    }

    @SuppressWarnings("unchecked")
    private Object withUrl(Object value, RenderContext renderContext, Set<String> dependencies)
            throws RepositoryException {
        if (value instanceof JCRNodeWrapper) {
            JCRNodeWrapper node = (JCRNodeWrapper) value;
            dependencies.add(node.getCanonicalPath());
            return absoluteUrl(node, renderContext);
        }
        if (value instanceof Map) {
            return withUrls((Map<String, ?>) value, renderContext, dependencies);
        }
        if (value instanceof List) {
            List<Object> values = new ArrayList<>();
            for (Object item : (List<?>) value) {
                Object withUrl = withUrl(item, renderContext, dependencies);
                if (withUrl != null) {
                    values.add(withUrl);
                }
            }
            return values.isEmpty() ? null : values;
        }
        return value;
    }

    /**
     * @return the live URL of a file, or the live URL of a page or a main resource with its vanity URL, with the
     * scheme and the host of the site, or null when the node has no URL
     */
    private String absoluteUrl(JCRNodeWrapper node, RenderContext renderContext) throws RepositoryException {
        URLGenerator urlGenerator = renderContext.getURLGenerator();
        String url;
        if (node.isNodeType(FILE_TYPE)) {
            url = liveFileUrl(node);
        } else {
            String language = renderContext.getMainResourceLocale().toString();
            url = rewrite(urlGenerator.getContext() + Render.getRenderServletPath() + "/" + Constants.LIVE_WORKSPACE + "/"
                    + language + node.getPath() + ".html", renderContext);
        }
        if (url == null) {
            return null;
        }
        return isAbsolute(url) ? url : urlGenerator.getServer() + url;
    }

    /**
     * @return the URL of a file in the live workspace, with the context path, whatever the workspace of its session
     */
    private static String liveFileUrl(JCRNodeWrapper node) {
        // The form of JCRNodeWrapperImpl.getUrl() for a file, with the live workspace in place of the session one.
        return node.getProvider().getHttpPath() + "/" + Constants.LIVE_WORKSPACE
                + Text.escapePath(node.getCanonicalPath());
    }

    private String rewrite(String url, RenderContext renderContext) {
        try {
            return urlRewriteService.rewriteOutbound(url, renderContext.getRequest(), renderContext.getResponse());
        } catch (IOException | ServletException | InvocationTargetException e) {
            logger.warn("Cannot apply the URL rewrite rules to {}: {}", url, e.getMessage());
            return url;
        }
    }

    private static boolean isAbsolute(String url) {
        String lowerCase = url.toLowerCase(Locale.ROOT);
        return lowerCase.startsWith("http://") || lowerCase.startsWith("https://");
    }

    /**
     * Matches when the module is active on the site of the request.
     */
    private static final class ModuleOnSiteCondition implements ExecutionCondition {

        @Override
        public boolean matches(RenderContext renderContext, Resource resource) {
            JCRSiteNode site = renderContext.getSite();
            return site != null && site.getInstalledModules().contains(MODULE_ID);
        }

        @Override
        public String toString() {
            return "site has module " + MODULE_ID;
        }
    }
}
