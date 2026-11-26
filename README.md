# SourceLegend's site

The public side of SourceLegend: the page that presents and installs it, the registration, the download links and the record of
installs and use. One Azure Function app serves it all; the product calls it at `<base>/install.sh`, `<base>/latest.json`,
`<base>/early.json` and `<base>/d/<file>`. The product itself is closed source and lives elsewhere: nothing of this repository goes
into a release.

## Layout

```
function/         the Function app (Node 24, TypeScript, its own package.json)
  src/            the router and the routes: downloads, pages, sign-in, the typed email; azure/ holds the Azure adapters
  pages/          the frame (_frame.html) and one body per page
  assets/         the pages' stylesheet, script and images
  scripts/        local.ts, the local runner; package.ts, which builds the zip Azure runs
  test/           the tests, over in-memory fakes
terraform/        the Azure side, with its README
docs/specs/       the designs
docs/plans/       the plans
```

## Working on it

Node 24 runs the TypeScript files directly. From the repository's root:

```sh
npm --prefix function install
npm --prefix function test             # every test
npm --prefix function run typecheck
```

**The local runner** serves the same router on this machine, without Azure, with the files of a release folder (for example the
product's `dist/`) in place of the storage container:

```sh
node function/scripts/local.ts --dir <folder> [--port <n>] [--as <provider>:<id>[:<email>]] [--providers github,google,aad]
```

It prints its address, then one JSON line per event and mail. `--as` signs in as that person when a sign-in button is used.
Pointing the product's install script at it (`CODESTORY_RELEASE_URL=<the runner's address>`) runs an install end to end.

## Azure

Creating the Azure side, registering the OAuth apps, publishing the Function, uploading a release and the checks to do by hand
after the first `apply`: [terraform/README.md](terraform/README.md). All of it is the owner's to run.
