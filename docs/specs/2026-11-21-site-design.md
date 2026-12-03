# SourceLegend's site: the page, registration, downloads and tracking

Design, 2026-11-21. This repository (`codestory-site`) is the public side of SourceLegend: the page people install from, the
registration, the download links and the record of installs and use. The product itself lives in the `codestory` repository and
is closed source; nothing of it is here, and nothing of this repository is in a release (user decision, 2026-11-21: the page and
the infrastructure have their own repository). The decisions are recorded in the product's `specs/decisions.md`, D51.

## Intent

A developer opens one page, copies one line and installs SourceLegend. Anyone can download. Someone who registers gets a tagged
install, support by email and new versions first, and the owner can see who installed and who still uses it, without running
anything per tester.

## Goals, non-goals, anti-goals

- **Goals.** One address for the page, the sign-in and every download. A locked storage account. Tracking that can be queried
  and joined with the registrations. Everything in Azure created by one Terraform script.
- **Non-goals.** A newsletter (deferred). The owner's own domain for the sender (deferred). An admin page. Accounts
  with passwords. Access control on downloads: early versions are an incentive, not a lock.
- **Anti-goals.** A site that asks the app for more than the contract's five values. A secret in the repository. A change that
  breaks an install line already on someone's machine.

## Approaches

1. **One Function app that records and redirects (chosen, user decision).** Every link goes through it; the files stay in a
   locked storage account behind short-lived signed addresses. The tracking is the app's own events. Installs depend on the
   Function app being up.
2. **A public storage container and its access log.** No service to run, but the files are public, the log's content is Azure's
   to define (whether it keeps a query string was never settled) and it can't be joined with registrations.
3. **A file per tester made by hand** (`npm run invite`). Rejected: the owner had to run it for every tester.

## The contract with the product

The product's package design (`docs/superpowers/specs/2026-11-21-package-design.md` in `codestory`, *The site and its
contract*) is the authority, because an installed copy can't be changed. In short:

- The installer and the app call `GET /install.sh`, `GET /latest.json`, `GET /early.json` and `GET /d/<file>` on `<base>`, and
  follow redirects.
- Every such request carries `?v=<version>&id=<installation id>&ref=<tag>&src=<store>&os=<system>-<arch>`; a value that isn't
  known is left out.
- A version file is `{ "version", "file", "sha256" }`; `file` is the package's name under `/d/`.
- A tag is 5–12 lowercase letters and digits.
- A release is uploaded by the owner: the files the product's release script names go into the container as they are.

## The routes

One Function app (`function/`, Node) serves everything at one
address, `https://<name>.azurewebsites.net`, which is the `<base>` of this document and the product's `SOURCELEGEND_RELEASE_URL`:

| Route | Does |
|---|---|
| `GET /` | the home page |
| `GET /<name>` | another page of the site: `/features`, its five articles (`/feature-sessions`, `/feature-diffs`, `/how-it-works`, `/feature-issues`, `/feature-mcp`) and `/license`; an unknown name answers 404 *(changed by the presentation's design, 2026-11-27)* |
| `GET /assets/<file>` | the pages' stylesheet, script, images, clips (`gif`) and fonts (`woff2`), from the Function's own files *(changed by the presentation's design, 2026-11-27)* |
| `GET /install.sh` | records an *install started* event, redirects to the file |
| `GET /latest.json`, `GET /early.json` | records a *check* event, answers the JSON itself (no redirect) |
| `GET /d/<file>` | records a *download* event, redirects to the package |
| `GET /.well-known/microsoft-identity-association.json` (and without `.json`, which Entra's check also asks for) | names the Microsoft Entra sign-in app, as JSON, for Entra's publisher-domain check; the app's id is fixed in `router.ts` *(user decision, 2026-12-02)* |
| `GET /api/register` | after a sign-in: makes or finds the registration, shows the page with the install line |
| `POST /api/register/email` | the typed email: sends the confirmation mail |
| `GET /api/confirm?t=<token>` | the link in the mail: makes or finds the registration, shows the page with the install line |

## Downloads and the locked storage account

- The storage account allows no anonymous read and no key access; it holds one private container with `install.sh`, the two
  json files and the packages. A redirect goes to the blob's address with a user-delegation SAS valid 10 minutes, which the
  Function signs with its managed identity. So there are no keys to rotate and no public file address.
- `curl -fsSL` and Node's `fetch` follow the redirect; the installer and the app only know `<base>`.
- **Installs and updates depend on the Function app being up** (accepted with the redirect design). A failed daily check stays
  silent. A failed install or update names the host and says what to do: try again in a few minutes, and if it keeps failing,
  write to the support address on the page. There is no manual download address any more, since no file is public.
- The sha256 in the json catches a broken download, not a taken-over host: script and checksum come from the same place.

## The page

```
SourceLegend                                   [what it does, a screenshot]

Install
  curl -fsSL https://…/install.sh | sh                                   [Copy]
  Needs Linux, macOS or WSL, git and Claude Code.

Register: support, and new versions first    (optional)
  [ ] Subscribe to news about new versions. We won't spam you, don't worry.
  [ Sign in with GitHub ]  [ Sign in with Google ]  [ Sign in with Microsoft ]
  or   Email [______________]  [ Send me the link ]
       → We sent a link to jan@example.com. Open it to get your install line.

  (after signing in, or from the link in the mail)
  Registered as jan@example.com
  → curl -fsSL 'https://…/install.sh?ref=k7f3q' | sh -s -- k7f3q         [Copy]
    Already installed?  sourcelegend register k7f3q

Privacy policy · License · support@…
```

- **Home opens with the presentation** *(changed by the presentation's design, 2026-11-27)*: its first screen, the argument,
  what SourceLegend does and its uses, as [the presentation's design](2026-11-22-presentation-design.md) has them; the sketch
  above is what follows, Install and Register as they were.
- **The privacy policy** *(user decision, 2026-11-27: "add a new section Privacy policy and move there paragraph")*: *What
  SourceLegend sends and stores* left Home for its own page, `/privacy` (`privacy.html`): the heading *Privacy policy*, then
  that section, its heading and its five paragraphs word for word, since the text is promised in four places. The footer's
  first link, once *What SourceLegend sends and stores* to `/#sent-and-stored`, is *Privacy policy* to `/privacy`. The
  product's texts link to no anchor of the site, only to its address, so nothing kept the old one *(builder's call)*.
- **The site will have more pages** (user decision, 2026-11-21): features, docs, videos and the like come later, and the
  first build makes room for them without writing them. So a page is two files' worth: one shared frame,
  `function/pages/_frame.html` (the head, the header with its navigation, the footer, both themes), and one body per page,
  `function/pages/<name>.html`. Home's body, `home.html`, is shown at `/` and the license's, `license.html`, at `/license`;
  the presentation adds `features.html` and its five articles *(changed by the presentation's design, 2026-11-27)*, and the
  privacy policy, `privacy.html`, is shown at `/privacy` (2026-11-27). Adding a page is adding a file and a navigation entry
  in the frame; no route or Terraform change.
- **The license page** (2026-11-26): the footer's *License* is the page `/license` (`license.html`), the text of
  [the license design](2026-11-26-license-design.md) with the site's address filled in. After it, the section *This site's
  typeface* (`#fonts`) carries IBM Plex's notice and the SIL Open Font License the fonts require *(user decision,
  2026-12-03)*. It is reached from the footer only, not the navigation.
- A page's name is lowercase letters, digits and `-`. `install.sh`, `latest.json`, `early.json`, `d`, `api`, `assets` and
  Azure's own `.auth` are taken by the contract and can never be page names; the route for pages matches only a name with a
  body file.
- The frame's navigation is *Features*, *How it works* and *Install* (a jump to Home's install section), listed in the
  frame; a body file no longer appears in it by itself *(changed by the presentation's design, 2026-11-27)*.
- Pages are plain HTML, no framework, no analytics but one. The Function fills in the base address, the support address and,
  on the home page, the buttons of the providers that are configured. The registered state is rendered by
  the server too, so nothing about the person travels in the address. The sign-in's session cookie is set by Azure when
  someone signs in; the page says so.
- **Google Analytics, behind a cookie bar** *(user decision, 2026-12-02: "this is a google analytics tag. add it to the
  page. add notice in privacy policy that we are using GA", then "can you add a simple cookie bar as well?")*: the frame
  carries a cookie bar, hidden until `site.js` shows it, with *Accept* and *Decline* styled alike. Google Tag Manager
  (`GTM-KKG9C6T9`, which holds the GA4 tag) loads only after *Accept*, from `site.js`, never from the page itself, so no
  inline script and no request to Google without consent. The choice is kept in `localStorage`; *Cookie settings* in the
  footer shows the bar again, and *Decline* after an *Accept* removes Google's cookies. Consent mode grants analytics
  storage only, never advertising. The CSP lets in Google's script, image and connect hosts and nothing else. The privacy
  policy's section *Google Analytics* (`/privacy#analytics`) says so; the sentence that the sign-in's was the only cookie is
  changed there. That paragraph is the site's own, not one of the four places that promise what the product sends
  *(builder's call)*.
- **A copied install line is a GA event** *(user decision, 2026-12-02: track the page, not the installs)*: with consent,
  *Copy* on an install line sends `install_line_copied` with `install_line` = `plain` or `registered`, never the line,
  which carries the visitor's tag.
- **Installs, updates and update checks go to GA from the Function, anonymous** *(user decision, 2026-12-02: "I need to
  distinguish between new install and update", then "ok, do it" to sending them without the id)*: they come from a terminal
  or the app, where GA's tag can't run, so the Function posts them to the Measurement Protocol's EU endpoint, alongside the
  Application Insights event (*What is recorded*), under the same 2-second bound. A download of `sourcelegend-<version>.tar.gz`
  whose `v` is that version, or is missing, is `sourcelegend_install` (the install script sends the version it installs);
  another `v` is `sourcelegend_update` with `from_version` (`sourcelegend update` sends the version it replaces). A check with
  `v` is `sourcelegend_check` with its channel; the install script's check, without `v`, isn't reported, nor is
  `/install.sh`. The params are the versions, `os`, `store` (`src`) and `channel`: never `id` or `ref`, and each event has a
  client id made up for it, so GA counts events, not installations (*(builder's call)*: a hash of the id was asked about and
  left out, since it would stay a lasting id for each machine). No device is touched, so there is no consent to ask; the
  privacy policy's GA section says it in one paragraph, the site's own, not one of the four places. A rerun of the install
  line on a machine that has SourceLegend counts as an install. On only when `ga_api_secret` is set (`terraform/README.md`,
  section 3a).
- Every page view is recorded as a *page* event with the page's name, like the other routes' events (no cookie).
- Videos are GIFs hosted on the site, each with a still, served by the assets route, which also serves `gif` and `woff2`:
  no video site's embed and none of its cookies *(changed by the presentation's design, 2026-11-27)*. Not decided, for when
  they are written: whether docs stay hand-written HTML or are made from Markdown.
- Its address is the Function app's own for now (user decision, 2026-11-21: no subdomain needed). The owner's domain is
  sourcelegend.ai (user decision, 2026-11-26). It goes on the Function app itself, the bare domain by a CNAME that Cloudflare
  flattens, not proxied, with Azure's free certificate; once set it is `<base>` (user decision, 2026-11-26: no fixed IP, which
  the Flex plan doesn't give, and no split of the pages from the Function). Terraform's `domain` variable adds it; old install
  lines keep working because the Azure address stays.
- The support address is a Terraform variable filled in by the owner. The page's text about SourceLegend is drafted by the builder
  from the product's `specs/spec0.md` for the owner to edit.

## Registering

- **Signing in** is the Function app's built-in authentication (App Service Authentication) with its Google, GitHub and
  Microsoft providers, set to let anonymous requests through; `/api/register` itself refuses a request with no signed-in
  identity. A button is a link to `<base>/.auth/login/<provider>?post_login_redirect_uri=…/api/register` (`google`, `github`,
  `aad`). Only a person's identity is asked for; no access to his repositories, mail or files.
- **The email is the id (user decision).** A registration is `{ email, name, tag, providers, news, newsAt, created }`; its key is
  the email, trimmed and lowercased. The same email through another provider, or typed and confirmed, is the same person and the
  same tag.
- **An email counts only when it is verified** (builder's call: the email joins identities, so an address a provider merely
  passes along would let one person reach another's registration). Google's `email_verified`; for GitHub the Function asks
  GitHub for the account's primary verified address with the sign-in's token (the `user:email` scope), because the profile's
  email is often hidden; for Microsoft only an address Microsoft marks verified. That GitHub call is the one piece of provider
  code the Function holds. How each provider says "verified" is checked by hand before the first real use, with a GitHub
  account whose email is private, a personal Microsoft account and a work account of another organisation.
- **A sign-in with no (verified) email is still registered (user decision):** the row is kept under the provider and its user
  id, with the email empty, and he gets his tag and early versions like anyone else. The page shows "Registered as <name>
  (GitHub)" and offers the email field to add an address, confirmed by mail as below.
- **One person, one tag** (builder's call). A sign-in is matched first by its email, then by its provider and user id. When an
  email arrives for a row that had none and another row already has that email, the two become one: the older row stays, takes
  the other's sign-ins and keeps the other's tag as an alias, so installs made with either tag still belong to him.
- **A typed email, confirmed by mail (user decision).** `POST /api/register/email { email, news }` makes no registration: it
  keeps a pending entry (a random token, the email, the news answer; valid 30 days, user decision) and sends one mail with the
  link `<base>/api/confirm?t=<token>`. Opening the link makes or finds the registration by its email, exactly as a sign-in does.
  - The link works until it expires, any number of times (mail scanners open links before people do, and confirming twice
    changes nothing). Asking again for the same address sends the same link again.
  - Opening the link confirms it, whoever opens it: the person, his mail scanner, or the person a signed-in requester typed
    the address of. A link asked for while signed in adds the address to the requester's registration, and the news answer
    is the requester's. Accepted: the worst outcome is an address subscribed to news it didn't ask for *(user decision,
    2026-11-26)*.
  - The form's answer is always "We sent a link to …", whether the address is registered or not.
  - Limits (builder's call): one mail per address per 10 minutes, a cap on mails per hour overall (so a script can't use up the
    mail service's quota), the fields' lengths capped, a hidden field that bots fill in. No CAPTCHA until abuse shows.
  - The mail is plain text: one sentence saying what it is, the link, and that ignoring it does nothing.
- **Sending mail** is Azure Communication Services Email, called by the Function with its managed identity. It starts on the
  Azure-managed sender domain, which needs no DNS and has low limits; the owner's own sender domain is a Terraform variable
  (deferred, user decision). Only the confirmation mail is sent.
- **Subscribe to news (user decision).** The registrations are also a mailing list. The checkbox starts unticked (builder's
  call: consent to mail has to be given, not assumed). Ticked, it is recorded as `news` with the time (`newsAt`). A later
  sign-in or confirmation with the box unticked leaves it as it was (builder's call: someone who comes back for his install
  line must not be unsubscribed by it); a mail to the support address unsubscribes. **The newsletter is deferred:** no
  newsletter and no unsubscribe link are built now.
- **Every registered user gets early versions** (user decision: everyone, for now). An installation with a tag reads
  `early.json`. It is an incentive, not a lock: an invented tag gets the early version too.
- **Support** is plain email to the address on the page. A registered user's mail is matched by its address to his tag, and by
  the tag to his installs, versions and system; an anonymous one pastes his `sourcelegend status`, which has the installation id.
- **The OAuth apps.** The owner registers three once (Google Cloud console, GitHub developer settings, Microsoft Entra), each
  with the callback `<base>/.auth/login/<provider>/callback`. Their client ids and secrets are Terraform variables in a
  gitignored `terraform.tfvars`. A provider whose variables are empty is left out and its button isn't shown, so the page can
  start with one.

## What is recorded

- **Events.** Each of the three recording routes writes one event: its kind, the time, and from the query `v` (version), `id`
  (installation id), `ref` (tag), `src` (store) and `os` (`<system>-<arch>`). The install script and the app send the same
  query on every request. Events go to Application Insights as custom events, with sampling off, into the Log Analytics
  workspace, where saved queries give: installs per day, downloads per version, update checks per day and per version,
  installations seen in the last 7 days, and installs and last-seen per tag. A page view writes a *page* event with the
  page's name and the time only (a browser sends no query), and one more saved query gives views per page per day.
  Installs, updates and update checks also go to Google Analytics, anonymous (*The page*, user decision, 2026-12-02).
- **IP addresses are left on Azure's defaults** (user decision, 2026-11-21): the Function adds no code or setting about them.
  Application Insights by default uses the address to fill in country, region and city and then stores it as `0.0.0.0`, so
  events and request logs carry a rough location but no address. The texts about what is stored say the site records each
  install, download, update check and page view with "a rough location (country and city)", "keeps no IP address" and keeps
  records "for a year" *(user decision, 2026-11-26: worded so it holds whether the location is the visitor's or the
  Function's region)*. The owner confirms on the real workspace that the address is stored as `0.0.0.0`; if it isn't, the
  settings change, not the text.
- **Use.** Once a day an installed app fetches `<base>/latest.json?…` (`early.json` on the early channel), and `sourcelegend update`
  does the same. That is the whole of what the app sends; the site must not ask it for more.
- **Personal data.** The registrations hold a name, an email, each provider's user id and the news answer; the pending entries
  hold an unconfirmed address for up to 30 days. A tag ties a registration to its events. The page says what is stored, what it
  is used for (support, news about versions, matching installs to the person) and that a mail to the support address removes
  the registration, while the install records stay until they expire, under a tag no longer tied to the person *(user
  decision, 2026-11-26)*. The owner removes a row by hand in the portal; there is no admin page.
- **Who keeps it.** Aitee Creative s.r.o. runs the site and keeps the data above *(user decision, 2026-11-26; the license
  design)*. The page names it with its IČO and address, and its sentence on what is sent says the app sends to it; the
  product's three other texts (install script, Settings, license) change with it, which is the owner's step there.
- **Legal basis, processors and rights** *(user decision, 2026-12-03: "add 1 / add 2 / 3")*: after *What SourceLegend sends
  and stores*, the privacy policy's sections *Why we may keep it* (`#legal-basis`: legitimate interest for the update check
  and the records, the person's request for the registration, consent for news), *Who else handles it* (`#processors`:
  Microsoft Azure, the sign-in providers, transfers outside the EU under the GDPR's safeguards) and, after *Google
  Analytics*, *Your rights* (`#rights`: access, correction, deletion, restriction, portability, objection, withdrawing
  consent, the complaint to ÚOOÚ). They are the site's own, not among the four places; the section on what is sent is
  unchanged.
- The page's text about what is sent and stored is one of the four places the product promises it (the page, the install
  script, the app's Settings, the license); the four must say the same.

## The host as code

The Azure side is a Terraform script, `terraform/` (user decision, 2026-11-21).

- **It creates:** a resource group; the storage account (no anonymous access, no shared keys) and its container; the Function
  app on a consumption plan with its own storage account, its authentication settings with the configured providers, and a
  managed identity that may read the container and sign its SAS, read and write the two tables (registrations, pending) and
  send mail, nothing else; the Communication Services resource with its email service and managed sender domain; Application
  Insights on a Log Analytics workspace; and the saved queries.
- **Variables:** the subscription, the location, a name prefix, the support address, each provider's client id and secret, the
  sender domain (empty for now) and the retention in days (default 365, so a year of installs stays countable). The local state
  file holds the secrets too; it is gitignored like `terraform.tfvars` (builder's call: one person, one small host; a remote
  state can come with a second person).
- **Outputs:** the base address, and the lines that upload a release into the container and publish the Function's code.
- **Running it is the user's step**, as uploading a release and publishing the Function are: `az login`, `terraform init`,
  `terraform apply`. Nothing in the product's build or release script runs Terraform or uploads.
- A `README.md` beside it has the commands, how to register each OAuth app (which fields, which callback address), the checks
  to do by hand after the first `apply` (below) and how to remove it all (`terraform destroy`).
- **To check on the real subscription, since none of it can be tested here:** that the chosen consumption plan takes the
  authentication settings with all three providers; that a request with a forged `x-ms-client-principal` header is not taken
  for signed in; that the checkbox's value survives the sign-in's redirect; which built-in role is the narrowest that lets the
  identity send mail (a custom role if none is narrow); and the mail's arrival, spam folder included.
- Table keys are encoded (an email may hold characters a key can't), and tables have no expiry of their own: a pending entry
  past its 30 days is refused when read and removed by a daily timer.

## Layout

```
function/     the Function app: the routes, the pages (`pages/`: the frame and one body per page), `assets/`, registration,
              mail, events (its own package.json)
terraform/    the Azure side, with its README
docs/specs/   this design
```

## Tests

- The handlers as plain functions over fake tables, a fake mail sender and a fake signer:
  - the recording routes: the event written, the redirect's address, the json answered, an unknown file (404), a request with
    no query (recorded with what there is);
  - sign-in: a new person, the same person again (the same tag), the same email through another provider or in other letter
    case (one row), an unverified email (treated as none), no email (a row under the provider's id), an email arriving later
    (filled in), two rows becoming one (the older tag stays, the other is an alias), no signed-in identity (refused);
  - news: ticked, kept by a later unticked sign-in;
  - the typed email: a mail with a token, the token confirmed (the same tag as an earlier sign-in with that address), confirmed
    twice (the same result), expired, a second request within 10 minutes (no second mail), the hourly cap, the same answer for
    a known and an unknown address;
  - the pages: the home page's configured providers' buttons only, the registered state, the no-email state; a second body
    file is served at its name inside the frame and appears in the navigation; an unknown name and a reserved name (404).
- `terraform fmt -check` and `terraform validate` (no Azure login needed). The `apply` and the checks by hand are the owner's on
  the real subscription.
- With the product: its install script run against this Function app started locally, once, before the first real release.

## Left to the builder

- The Function's programming model and file split, and which Azure libraries it needs.
- How a tag is made (random, checked for a clash).
- The page's look, within plain HTML and both themes.

## Unresolved

1. The Azure points listed under *The host as code* can only be checked on the real subscription; each has a fallback that
   doesn't change what a tester sees (a custom role, a nonce for the checkbox, the handler's own check of the identity).
2. Deferred by the owner: the newsletter, the sender address on his own domain (sourcelegend.ai), and the further
   pages (features, docs, videos) with their two open points above.
3. The page's text about SourceLegend, and the support address (a variable).
