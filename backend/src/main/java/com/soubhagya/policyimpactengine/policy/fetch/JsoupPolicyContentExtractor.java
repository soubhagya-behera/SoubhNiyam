package com.soubhagya.policyimpactengine.policy.fetch;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Set;

import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.jsoup.nodes.Node;
import org.jsoup.nodes.TextNode;

/**
 * Jsoup-based {@link PolicyContentExtractor}.
 *
 * <p>Parses the raw HTML leniently (malformed but parseable documents do
 * not fail), removes {@code script} and {@code style} elements, and collects
 * visible text from the document body in document order — one line per
 * leaf block element (headings, paragraphs, list items, and similar), so
 * basic document structure is preserved. Inline content such as link text
 * is kept; markup, URLs, and head metadata (for example {@code title})
 * are not returned.
 *
 * <p>HTML entities are decoded by the parser as part of producing text.
 * No project-level canonicalization is applied here: whitespace handling
 * is limited to what producing text lines strictly requires
 * (Jsoup's standard text production plus trimming of line edges).
 * Canonical normalization is a later slice.
 *
 * <p>Deterministic: the same HTML input always yields the same output.
 * Plain Java with no Spring, persistence, or I/O dependencies.
 */
public class JsoupPolicyContentExtractor implements PolicyContentExtractor {

	/**
	 * Elements treated as structural blocks. A block element that contains
	 * another block element is traversed rather than emitted, so nested
	 * containers never duplicate the text of their leaf blocks.
	 */
	private static final Set<String> BLOCK_TAGS = Set.of(
			"h1", "h2", "h3", "h4", "h5", "h6",
			"p", "li", "blockquote", "pre", "dt", "dd",
			"div", "section", "article", "main", "header", "footer",
			"aside", "nav", "figure", "figcaption",
			"table", "thead", "tbody", "tfoot", "tr", "td", "th",
			"ul", "ol", "dl");

	/**
	 * Maximum nesting depth traversed below {@code body}. Exceeding it fails
	 * with a permanent {@link PolicyFetchException} instead of risking a
	 * stack overflow on hostile or malformed HTML.
	 */
	static final int MAX_DOM_DEPTH = 256;

	/**
	 * Maximum number of DOM nodes visited below {@code body}. Exceeding it
	 * fails with a permanent {@link PolicyFetchException} rather than doing
	 * unbounded extraction work.
	 */
	static final int MAX_DOM_NODES = 20_000;

	@Override
	public String extract(String html) {
		if (html == null || html.isBlank()) {
			return "";
		}
		Document document = Jsoup.parse(html);
		document.select("script, style").remove();
		Element body = document.body();
		if (body == null) {
			return "";
		}
		List<String> lines = new ArrayList<>();
		collectBlocks(body, lines);
		return String.join("\n", lines);
	}

	private static void collectBlocks(Element body, List<String> lines) {
		List<Node> nodes = new ArrayList<>();
		Deque<NodeDepth> pending = new ArrayDeque<>();
		pending.push(new NodeDepth(body, 0));
		while (!pending.isEmpty()) {
			NodeDepth current = pending.pop();
			if (current.depth() > MAX_DOM_DEPTH) {
				throw new PolicyFetchException(
						"HTML content exceeded maximum traversal depth of " + MAX_DOM_DEPTH);
			}
			if (nodes.size() >= MAX_DOM_NODES) {
				throw new PolicyFetchException(
						"HTML content exceeded maximum node count of " + MAX_DOM_NODES);
			}
			nodes.add(current.node());
			List<Node> children = current.node().childNodes();
			for (int i = children.size() - 1; i >= 0; i--) {
				pending.push(new NodeDepth(children.get(i), current.depth() + 1));
			}
		}

		IdentityHashMap<Element, Boolean> hasBlockDescendant = new IdentityHashMap<>();
		for (int i = nodes.size() - 1; i >= 0; i--) {
			if (nodes.get(i) instanceof Element element) {
				boolean has = false;
				for (Node child : element.childNodes()) {
					if (child instanceof Element childElement
							&& (BLOCK_TAGS.contains(childElement.normalName())
									|| Boolean.TRUE.equals(hasBlockDescendant.get(childElement)))) {
						has = true;
						break;
					}
				}
				hasBlockDescendant.put(element, has);
			}
		}

		Deque<Node> traversal = new ArrayDeque<>();
		pushChildren(body, traversal);
		while (!traversal.isEmpty()) {
			Node node = traversal.pop();
			if (node instanceof TextNode textNode) {
				String text = textNode.text().trim();
				if (!text.isEmpty()) {
					lines.add(text);
				}
			}
			else if (node instanceof Element child) {
				if (Boolean.TRUE.equals(hasBlockDescendant.get(child))) {
					pushChildren(child, traversal);
				}
				else {
					String text = child.text().trim();
					if (!text.isEmpty()) {
						lines.add(text);
					}
				}
			}
		}
	}

	private static void pushChildren(Element parent, Deque<Node> traversal) {
		List<Node> children = parent.childNodes();
		for (int i = children.size() - 1; i >= 0; i--) {
			traversal.push(children.get(i));
		}
	}

	private record NodeDepth(Node node, int depth) {
	}
}
