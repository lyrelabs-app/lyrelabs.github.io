# LyreLabs core documentation

Core includes the [platform developer index](developer/index.md), the [user guide overview](user/index.mdx), and the shared account and theme references.

Register publishable chapters and assets in `docs.manifest.json`. Store application chapters in the corresponding `docs/<app>/` directory. The [documentation portal](../../README.md) assembles all registered files and checks cross-chapter links. Run `npm run docs:build` in the portal root to validate the full site.
