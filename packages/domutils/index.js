// Cheerio Select 2 and CSS Select 5 import the node guards from DomUtils 3.
// DomUtils 4 moved those exports to DomHandler.
export * from 'domutils-modern';
export { isTag, isText, isComment, isCDATA, isDocument, isDirective, hasChildren } from 'domhandler';
