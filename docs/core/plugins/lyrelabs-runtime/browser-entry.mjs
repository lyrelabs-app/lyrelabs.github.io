// Keep the staged browser module outside the server's CommonJS import transform.
export async function createBrowserRuntime(baseUrl) {
    const entry = new URL('src/embed/docs-api.js', baseUrl).href;
    const { createLyreLabsApi } = await import(/* webpackIgnore: true */ entry);
    return createLyreLabsApi({ baseUrl });
}
