export function containsPublicLink(value) {
  if (typeof value !== "string") return false;
  return /(?:https?:\/\/|www\.)\S+|\[[^\]]+\]\((?:https?:\/\/|www\.)[^)]+\)|\b(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/\S*)?/i.test(value);
}

export function assertNoPublicLinks(item, filename = "queue item") {
  for (const field of ["text", "title"]) {
    if (containsPublicLink(item?.[field])) {
      throw new Error(`${filename}: public field "${field}" contains a link. Remove links from Square post text/title; keep source URLs only in the queue metadata "sources" array. Nothing was published.`);
    }
  }
}
