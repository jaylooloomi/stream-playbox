// Assigning textContent replaces text nodes even when the label is identical.
export function setLabel(node, text) {
  if (node.textContent !== text) node.textContent = text;
}
