function cleanSpacing(value) {
  return value
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([,.;!?])/g, "$1")
    .replace(/([,;:])\s*([,;:])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * Remove public links without blocking the post. Markdown links keep their
 * human-readable label; direct URLs, www links and bare domains are removed.
 */
export function stripPublicLinks(value) {
  if (typeof value !== "string") return value;
  let result = value;
  result = result.replace(/\[([^\]]+)\]\((?:https?:\/\/|www\.)[^)]+\)/gi, "$1");
  result = result.replace(/(?:https?:\/\/|www\.)[^\s<>]+/gi, "");
  result = result.replace(/\b(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s<>]*)?/gi, "");
  return cleanSpacing(result);
}

export function sanitizePost(item) {
  if (!item || typeof item !== "object") return item;
  return {
    ...item,
    ...(typeof item.text === "string" ? { text: stripPublicLinks(item.text) } : {}),
    ...(typeof item.title === "string" ? { title: stripPublicLinks(item.title) } : {})
  };
}
