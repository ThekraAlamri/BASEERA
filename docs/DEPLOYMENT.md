# Approved-publication procedure

Recommended option: GitHub Pages on a public repository under GitHub Free. GitHub's official documentation was checked on December 9, 2026. It lists public-repository Pages availability, a recommended 1 GB source repository limit, a 1 GB published site limit, and a 100 GB/month soft bandwidth limit. The verified build is well below the site-size limit.

After the owner explicitly approves public publication, prepare the approved repository, select **GitHub Actions** as the Pages source, and invoke the manual **Publish BASEERA to GitHub Pages** workflow. It builds from the lockfile, runs the release checks, and deploys only the dist artifact. Confirm the resulting URL and then update README. The workflow has no push trigger.

The build uses relative assets and hash routes, compatible with a repository subpath and a basic static server. Deploy the entire dist directory, including the extension ZIP, SDK ZIP, SDK example, and voice diagnostics. Verify Arabic RTL, English LTR, the two downloads, and the scanner through the published URL before distributing it.

Cloudflare Pages is a second option with documented Free-plan limits. Upload dist using Direct Upload after approval. This alternative needs a Cloudflare account. Neither provider is required for local use.

- [GitHub Pages availability](https://docs.github.com/en/pages/getting-started-with-github-pages/about-github-pages)
- [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)
- [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/)
