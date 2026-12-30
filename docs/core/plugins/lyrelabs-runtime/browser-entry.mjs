// Keep the staged browser module outside the server's CommonJS import transform.
export async function createBrowserRuntime(baseUrl, path = 'src/embed/docs-api.js') {
    const entry = new URL(path, baseUrl).href;
    const { createLyreLabsApi } = await import(/* webpackIgnore: true */ entry);
    return createLyreLabsApi({ baseUrl });
}
