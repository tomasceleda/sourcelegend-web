# The Azure side of SourceLegend's site

Everything here is the owner's to run: `az login`, `terraform apply`, registering the OAuth apps, publishing the Function,
uploading a release and `terraform destroy`. The builder only checked the files with `terraform init -backend=false`, `fmt` and
`validate`; nothing here has run against Azure yet.

## 1. What `apply` creates

In one resource group, `<prefix>-site`:

- **The release storage account** `<prefix>files`: no anonymous read and no shared keys. It holds the private container
  `releases` (the files a release uploads) and the tables `people` (registrations) and `pending` (typed addresses waiting for
  their confirmation).
- **The Function app** `<prefix>-site` on a Flex Consumption plan (`<prefix>-plan`), Node 24, with its own storage account
  `<prefix>host` (the host's leases and the deployed package, nothing of the site's data), App Service Authentication with the
  providers you configured, and a system-assigned identity. That identity may: ask for the delegation key that signs download
  links (*Storage Blob Delegator* on the release account), read the container (*Storage Blob Data Reader*), read and write the
  two tables (*Storage Table Data Contributor*) and send mail (the custom role `<prefix>-mail-sender`, on `<prefix>-mail`
  only). Nothing else, with one caveat: the actions Microsoft lists for sending with an identity include
  `Microsoft.Communication/CommunicationServices/Write`, a control-plane write, so the identity could also change the
  `<prefix>-mail` resource's own settings (its linked domains, for one). It can't reach any other resource.
- **With `domain` set:** the domain bound to the Function app, with an App Service managed certificate (free, renewed by Azure).
- **Mail:** a Communication Services resource `<prefix>-mail`, its email service `<prefix>-email` and the Azure-managed sender
  domain (or `sender_domain`), linked to each other.
- **Records:** a Log Analytics workspace `<prefix>-logs` keeping `retention_days` days, Application Insights `<prefix>-insights`
  on it, and seven saved searches in the category *SourceLegend*.
- **For you:** *Storage Blob Data Contributor* on the `releases` container, so the upload lines below work.

**It costs money on your subscription**, all of it usage-based and small at this scale: the Function's executions and memory
time (it scales to zero, with no always-ready instance), the two storage accounts, Log Analytics ingestion and the retention past
the free days (365 days by default, so a year of installs stays countable), and each mail sent. Check the Azure pricing pages
for today's numbers.

**No cap on scale-out.** Terraform sets no `maximum_instance_count`, so the provider sets its default, 100 instances, and
the app scales out that far: a flood of requests is served, and billed. To cap it, add
`maximum_instance_count = <n>` to `azurerm_function_app_flex_consumption.site` in `function.tf` and apply; requests past the
cap then wait or fail. The owner's choice; none is set.

## 2. The commands

From this folder, `terraform/`:

```sh
az login
az provider register -n Microsoft.Insights --wait   # once per subscription (Notes from the build)
cp terraform.tfvars.example terraform.tfvars   # then fill it in; it is gitignored, never commit it
terraform init
terraform apply
```

`terraform.tfvars` and the state file (`terraform.tfstate`, also gitignored) hold the OAuth secrets and the host storage's key.
Keep both on your machine only.

Then publish the Function's code with the lines `terraform output -raw publish` prints, run from the repository's root:

```sh
npm --prefix function install            # once
npm --prefix function run package        # builds function/dist/site.zip
az functionapp deployment source config-zip -g <prefix>-site -n <prefix>-site --src function/dist/site.zip
```

Publish again after every change to `function/`. A change to the `.tf` files or to `terraform.tfvars` takes another
`terraform apply`, which doesn't republish the code.

The values to fill in:

| Variable | What |
|---|---|
| `subscription_id` | `az account show --query id -o tsv` |
| `location` | an Azure region that offers the Flex Consumption plan, for example `westeurope` |
| `data_location` | where Communication Services keeps its data at rest: `Europe` by default |
| `prefix` | 3 to 12 lowercase letters and digits; the site is `https://<prefix>-site.azurewebsites.net`, so `<prefix>-site` must be free as an azurewebsites.net host name, and the storage account names `<prefix>files` and `<prefix>host` must be free in all of Azure |
| `domain` | empty at first; the owner's domain, for example `sourcelegend.ai`, once its DNS records are made (section 2a) |
| `support_email` | the address the page names for support and for removing a registration |
| `github_…`, `google_…`, `microsoft_…` | from the OAuth apps (section 3); a provider left empty has no button, and an id without its secret stops the `apply` |
| `sender_domain` | empty: the Azure-managed domain, which needs no DNS (your own domain is deferred) |
| `retention_days` | 30 to 730; 365 by default, which the page promises as "kept for a year": another value changes that sentence in all four places |
| `mail_per_hour` | the site's cap on confirmation mails per hour; 10, the Azure-managed domain's own limit |

The first `apply` needs at least one OAuth app: Azure's sign-in module, which stays on to strip a forged identity
header, takes no configuration without a provider. `<base>` is known before the `apply`, `https://<prefix>-site.azurewebsites.net`,
so register one app with it first (GitHub is the quickest), fill in its two values, apply, then add the others and apply again.
Or put any placeholder in one provider's id and secret: the apply goes through, and that provider's button fails until the real
values replace them. With a domain coming (section 2a), placeholders save registering the apps twice.

## 2a. Your domain

The site can answer at the owner's domain (`domain`, for example `sourcelegend.ai`). The domain then becomes `<base>`: the
pages, the mails, the sign-in callbacks and the install line use it, and so must new releases (`SOURCELEGEND_RELEASE_URL`). The
Azure address keeps answering, so install lines and releases made before still work. Azure gives the domain a free certificate
and renews it.

The bare domain needs a DNS provider that takes a CNAME on it (Cloudflare does, by flattening): the app's IP isn't fixed, so an
A record would break when it changes.

1. With `domain` still empty, `apply`, then `terraform output -raw dns`. It prints two records: a CNAME from the domain to
   `<prefix>-site.azurewebsites.net` and a TXT `asuid.<domain>` holding Azure's verification id.
2. Make both at the DNS provider. In Cloudflare: *DNS → Records*, the CNAME with name `@`, the TXT with name `asuid`, and the
   CNAME's proxy status **DNS only** (grey cloud). Proxied, Cloudflare would stand between visitors and the site: every request
   would come from a Cloudflare address, so the rough location the page promises would be Cloudflare's, and Azure's check for
   the certificate could fail.
3. When `dig +short TXT asuid.<domain>` shows the id, set `domain` in `terraform.tfvars` and `apply`. The certificate takes a
   few minutes.
4. Point each OAuth app's callback at the new `<base>` (section 3): sign-in comes back to the address it started on, and an app
   knows only one. Then `curl -sS -o /dev/null -w '%{http_code}\n' <base>/` prints 200 over https.
5. Build the product's next release with `SOURCELEGEND_RELEASE_URL=<base>`.

On the Azure address, after this, the email form answers that it works only on `<base>`, and the sign-in buttons fail at the
provider; the contract's addresses (`/install.sh`, `/latest.json`, `/early.json`, `/d/<file>`) work on both.

`www.<domain>` isn't bound to the app. To have it, add a Cloudflare redirect rule from `www.<domain>` to `https://<domain>`
(its record proxied, which a redirect needs). If Azure won't issue the certificate for the bare domain, the fallback is a
subdomain such as `www.<domain>` as `domain`, with its CNAME and `asuid.www` TXT, and the redirect the other way.

## 3. Registering each OAuth app

`<base>` is the `base` output (`terraform output -raw base`). Each provider calls back to
`<base>/.auth/login/<provider>/callback`. Only a person's identity is asked for; no access to repositories, mail or files.

**GitHub** (github.com, *Settings → Developer settings → OAuth Apps → New OAuth App*; an OAuth app, not a GitHub App):

- Application name: SourceLegend; Homepage URL: `<base>`; Authorization callback URL: `<base>/.auth/login/github/callback`.
- *Generate a new client secret*.
- The Client ID goes into `github_client_id`, the secret into `github_client_secret`. Terraform asks for the scope `user:email`,
  so the Function can read the account's primary verified address even when the profile hides it.

**Google** (Google Cloud console, a project of its own):

- *Google Auth Platform* (the OAuth consent screen): app name, support email, audience *External*, the scopes `openid`, `email`
  and `profile` only. Publish it (*In production*); in *Testing* only the test users you list can sign in.
- *Clients → Create client*, type *Web application*: Authorized JavaScript origin `<base>`; Authorized redirect URI
  `<base>/.auth/login/google/callback`.
- The Client ID goes into `google_client_id`, the Client secret into `google_client_secret`.

**Microsoft** (Microsoft Entra admin center, *App registrations → New registration*):

- Supported account types: *Accounts in any organizational directory and personal Microsoft accounts*.
- Redirect URI: platform *Web*, `<base>/.auth/login/aad/callback`.
- *Certificates & secrets → New client secret*; copy its Value at once, it isn't shown again. Note when it expires: a new one
  then goes into `terraform.tfvars` and another `apply`.
- *Token configuration → Add optional claim*, token type *ID*: `email` and `xms_edov` (whether Microsoft has verified the
  address). Without them a work account is registered with no email.
- The Application (client) ID goes into `microsoft_client_id`, the secret's Value into `microsoft_client_secret`. Terraform signs
  in through `https://login.microsoftonline.com/common/v2.0`, so any organisation's and personal accounts are taken.

## 3a. Google Analytics for installs and updates

The Function reports each install, update and update check to Google Analytics through the Measurement Protocol, as
`sourcelegend_install`, `sourcelegend_update` (with `from_version`) and `sourcelegend_check`, with the version, the system, the
store and the channel. Never the installation id or the tag, and each event has a client id of its own, so GA counts events,
not installations; those stay in Application Insights (section 5).

- In Google Analytics: *Admin → Data streams →* the web stream (`G-QBX396QR4R`) *→ Measurement Protocol API secrets → Create*.
- The secret's value goes into `ga_api_secret` in `terraform.tfvars`; `terraform apply`. Another stream's id goes into
  `ga_measurement_id`. An empty secret turns the reports off.
- To see the parameters in reports: *Admin → Custom definitions → Create custom dimension*, scope *Event*, for `version`,
  `from_version`, `os`, `store` and `channel` (and `install_line`, the page's copy event).

## 4. Publishing a release

The product's release script builds into its `dist/` folder and uploads nothing. Upload with the lines
`terraform output -raw upload` prints, `<dist>` being that `dist/` folder and `<version>` the version just built:

```sh
az storage blob upload --auth-mode login --account-name <prefix>files -c releases -f <dist>/sourcelegend-<version>.tar.gz -n sourcelegend-<version>.tar.gz
az storage blob upload --auth-mode login --account-name <prefix>files -c releases -f <dist>/install.sh -n install.sh --overwrite
az storage blob upload --auth-mode login --account-name <prefix>files -c releases -f <dist>/early.json -n early.json --overwrite
az storage blob upload --auth-mode login --account-name <prefix>files -c releases -f <dist>/latest.json -n latest.json --overwrite
```

In this order: the package first, so a version file never names a package that isn't there yet, and the version files last. Each
line names its file, so nothing else in `dist/` goes up: not the earlier packages, and not a test build in `dist/draft/`. The
package line has no `--overwrite`, so a version's package, once uploaded, never changes under the checksum the version files
give; `az` stops with `ResourceExistsError` if it is already there.

- **A plain or an early release** (`npm run release`, `npm run release -- --early`): all four lines. An early release leaves
  `dist/latest.json` as the site has it, so uploading it again changes nothing.
- **A promote** (`npm run release -- --promote`) builds nothing and changes only `latest.json`: run the `latest.json` line alone.
  The package is already on the site, and its line would stop at it.

The role that lets you upload can take a few minutes to arrive after the first `apply`; a 403 right after it is that.

## 5. The checks by hand after the first `apply`

None of this can be tested without Azure. Each check says what to look at and what to do if it fails.

1. **The page and the install script.** `<base>/` shows the home page, not the Functions welcome page (the setting
   `AzureWebJobsDisableHomepage` hides that one). `curl -sI <base>/install.sh` answers a redirect to a blob address with a
   signature, and `curl -fsSL <base>/install.sh` gets the file. *Fallback:* a 500 with "Something went wrong" means the app
   started but a setting or a role is missing: the Function's log (Application Insights, *Failures* or `traces`) names it. A
   failure to sign the link names the delegation key: check *Storage Blob Delegator* on `<prefix>files` for the app's identity
   (role assignments can take a few minutes to arrive).

   **No cookie before a sign-in.** The page promises that the only cookie is the sign-in's. `curl -sI <base>/` and
   `curl -sI <base>/install.sh` must show no `set-cookie` line, in particular no `ARRAffinity` or `ARRAffinitySameSite`.
   *Fallback:* if they set one, turn the instance affinity off and check again:

   ```sh
   az resource update --ids "$(az functionapp show -g <prefix>-site -n <prefix>-site --query id -o tsv)" --set properties.clientAffinityEnabled=false
   ```

   Terraform can't set it: azurerm 5.15.0's `azurerm_function_app_flex_consumption` has no `client_affinity_enabled`. A later
   `apply` may set it back, so look at the headers again after each one.
2. **The authentication settings.** In the portal, the app's *Authentication* page shows the providers you configured, *Allow
   unauthenticated access*, and the token store on. Each button on the page signs in and comes back to the page with the install
   line. *Fallback:* if the Flex Consumption plan refused the settings, the older consumption plan takes them: switch
   `function.tf` to `azurerm_linux_function_app` on a `Y1` plan.
3. **A made-up sign-in is refused.** The Function trusts the `x-ms-client-principal` header only because App Service
   Authentication removes one a client sends. This check is essential:

   ```sh
   p=$(printf '{"auth_typ":"github","claims":[{"typ":"http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier","val":"1"}]}' | base64 | tr -d '\n')
   curl -s -o /dev/null -w '%{http_code}\n' -H "x-ms-client-principal: $p" <base>/api/register
   ```

   It must print `401`. Authentication is enabled even with no provider configured, so this holds then too; check it again
   after any change to the providers. *Fallback:* if it prints `200`, the request was taken for a GitHub sign-in with the id
   `1` and has already made a registration. Take the site down (`az functionapp stop`) until `/api/register` checks the session
   itself by asking `<base>/.auth/me` with the request's cookie, and delete the rows it made in the `people` table (section 6:
   the `t:` row whose `providers_json` holds `{"provider":"github","id":"1"}`, and the `i:` row whose `tag` is that row's
   tag).
4. **The ticked box survives the sign-in.** Tick *news*, sign in, and look at your row in the `people` table (section 6): `news`
   is `true`. *Fallback:* a nonce kept in the `pending` table, carried through the sign-in in place of the box's value.
5. **The verified email of each provider.** A GitHub account whose email is private is registered with its primary verified
   address: this needs the token store, which hands the Function the GitHub token. A personal Microsoft account and a work
   account of another organisation are each registered with the right email, or with none when Microsoft hasn't verified it.
   *Fallbacks:* no email for GitHub means no token reached the Function: the token store on Flex Consumption may need a blob
   container (`token_store_sas_setting_name`, a SAS address, which the keyless release account can't give; the host account
   can). No email for Microsoft: check the optional claims `email` and `xms_edov`; if sign-in itself fails, tick *ID tokens*
   under the app registration's *Authentication*.
6. **The confirmation mail.** Type an address into the form: the mail arrives, look in the spam folder too, from
   `DoNotReply@…azurecomm.net`, sent by the app's identity with the custom role `<prefix>-mail-sender`. *Fallback:* if the send
   is refused for want of a permission, assign the narrowest built-in role that sends (*Communication and Email Service Owner*)
   on `<prefix>-mail` in place of the custom one. The Function takes a mail as sent once the service has accepted it (its
   202), and waits for that 10 seconds at most; it never asks for a mail's status afterwards. So a 503 page ("We couldn't send
   the mail") while the mail still arrives means the 10 seconds ran out before the 202 came: the log says "the send was not
   accepted within 10000 ms". If that happens more than rarely, raise `WAIT_MS` in `function/src/azure/mail.ts`. A 429 in the
   log ("status 429") is the Azure-managed domain's send limit: 5 mails a minute and 10 an hour for the whole subscription
   (Microsoft's *Service limits for Azure Communication Services*, updated 2026-09-23), which no request can raise; only your
   own domain can. The site's cap (`mail_per_hour`, 10) keeps to the hourly limit but not to the per-minute one, so a burst of
   six mails in a minute meets it; anything else in the subscription that sends mail spends the same limits.
7. **Where an event is placed.** Open `<base>/`, then in the Log Analytics workspace run
   `AppEvents | where Name == "page" | take 10`: the event is there under its name, with `page` in `Properties`. Look at
   `ClientCountryOrRegion`, `ClientStateOrProvince`, `ClientCity` and `ClientIP`. The Function sends its custom events with no
   client address, so Application Insights will likely place them at the Function's own Azure region, not the visitor's country
   and city. The page says "a rough location (country and city)" and "It keeps no IP address" (`function/pages/home.html`),
   which holds either way. What must hold is `ClientIP`: `0.0.0.0` or empty. If it holds a real address, the page's promise is
   false; fix the setting, not the text.

   Then do the same in `AppRequests`, where the Functions host records every request on its own:
   `AppRequests | where TimeGenerated > ago(1h) | project TimeGenerated, Url, ClientCountryOrRegion, ClientStateOrProvince,
   ClientCity, ClientIP | take 20`. Two things to look at:

   - **The location columns.** The host sees the visitor's address, so these likely hold the visitor's own country and
     city, which the page's "rough location" covers. If `ClientIP` holds the address itself rather than `0.0.0.0`, "It keeps
     no IP address" is false: fix the setting, not the text.
   - **The `Url` column** keeps each request's full address with its query for `retention_days` days: the contract's
     `?v=&id=&ref=&src=&os=` on every install script, version file and download, and `/api/confirm?t=<token>`, the link
     mailed to a person, which registers that address for whoever opens it until it expires (30 days). Whether to keep these
     is your call. A lower `retention_days` shortens it for every record; an ingestion-time transformation on `AppRequests`
     (Azure Monitor's workspace transformations; check that the table takes one) can strip the query from `Url` before it
     is stored. The page already says the records hold "the details above" (the query's values) for a year, so stripping
     only keeps less than it promises; a lower `retention_days` changes "for a year" in all four places.
8. **A cold start.** Leave the site alone until the app has scaled to zero (an idle hour is plenty; the app's
   *Metrics* show the instance count), then
   time `curl -fsSL -o /dev/null -w '%{time_total}\n' <base>/install.sh` and look for its `install` event in `AppEvents`. Loading
   `applicationinsights` 3.x alone costs about 1 to 1.6 seconds. If the wait disappoints, or the event is missing (an event
   that isn't sent within 2 seconds is dropped so the install goes on), the levers are: an always-ready instance (`always_ready`
   in `function.tf`; it costs money every hour), `applicationinsights` 2.x, or a small `fetch` to the ingestion endpoint in
   place of the package. The owner's choice.
9. **The product's install script against the real address, once:** `curl -fsSL <base>/install.sh | sh` on a clean machine,
   after a first release is uploaded (section 4), and then `sourcelegend update`. Each request shows up in `AppEvents`.

The `apply` also warns (a `check` block) if Azure gave the app a host name other than `<prefix>-site.azurewebsites.net`, since
the pages and mails use that address: then set `base` in `main.tf` to the `base` output and apply again.

## 6. Looking a person up, and removing one

- **Looking up.** In the portal, `<prefix>files` → *Storage browser* → *Tables* → `people`. His registration is the row keyed
  `t:<tag>`, holding his name, email, providers, `news` and tag; find it by his email or name. Then run the saved search
  *Installs and last seen per tag* (Log Analytics → *Logs* → *Queries* → *SourceLegend*) and find his tag in it, and his aliases'
  tags if the row lists any. A saved search without its own time filter takes the time range picked above the query, *Last 24
  hours* at first: widen it.
- **Removing.** In the `people` table, delete every row of his, all of them: his `t:<tag>` row; every `t:` row whose
  `aliasOf` is his tag (a registration merged into his); every `e:` row and every `i:` row (one per email and per provider
  sign-in) whose `tag` is his tag or one of those aliases' tags. The `e:` and `i:` keys are encoded, so find those rows by
  their `tag` column. A row left behind does no harm: the Function treats an `e:` or `i:` row whose `t:` row is gone as absent
  and replaces it at the next sign-in. The `pending` table's rows for an address he typed go by themselves within 30 days.
  His events stay, under a tag nobody owns any more.

## 7. Removing it all

```sh
terraform destroy
```

It removes the resource group with everything in it: the releases, the registrations and the records. The custom role and the
role assignments go with it. The OAuth apps stay where you registered them; delete them there.

## Notes from the build

Where the provider's documentation (azurerm 5.15.0) differed from the plan, the documentation was followed:

- **azurerm 5.x, not 4.x.** 5.15.0 is the newest release; the plan, written from memory, said 4.x. Two of 5.0's changes show
  here: the provider no longer registers Azure resource providers on its own, so `main.tf` lists the six this needs; and
  Communication Services' `data_location` is now required, so it is a variable (`Europe` by default).
- **From the first real `apply` (2026-11-26):** `Microsoft.Insights` stayed *NotRegistered* though `main.tf` lists it, and
  Application Insights failed with `MissingSubscriptionRegistration`. On a new subscription, run
  `az provider register -n Microsoft.Insights --wait` before the first `apply`; a failed `apply` simply goes on when run again.
  And a table made with `storage_account_id` has no `resource_manager_id` (it is null): its `id` is the Azure resource id, which
  the tables' role assignments use as their scope. Last, a Flex Consumption app keeps its certificates under the site
  (`Microsoft.Web/sites/certificates`): azurerm's `azurerm_app_service_managed_certificate` is refused ("site scoped certificate
  feature enabled"), so `domain.tf` makes the domain's managed certificate and its SNI binding with the `azapi` provider, the
  only thing that provider does here. If a `destroy` stops at that certificate while it is still bound, run it again or delete
  the resource group.
- **`azurerm_function_app_flex_consumption` takes `auth_settings_v2`**, so the Flex Consumption plan stays; the `Y1` fallback
  isn't needed unless Azure itself refuses (check 2).
- **Application Insights' connection string** goes in `site_config.application_insights_connection_string`, as the documentation
  asks; the provider writes it as the setting `APPLICATIONINSIGHTS_CONNECTION_STRING`, the name `config.ts` reads.
- **The host's own storage account uses its key** (`StorageAccountConnectionString`, the documentation's example). With the
  identity instead, the provider (5.15.0) still writes an `AzureWebJobsStorage` connection string with an empty key. That account
  holds no data of the site's; the release account stays keyless.
- **Node 24:** Flex Consumption offers Node 22, 24 and 26 (preview); 24 is the newest that isn't a preview, and the code is built
  for it.
- **The upload lines** name each file with `az storage blob upload`, not `upload-batch` with a pattern: a pattern's `*` also
  matches across `/`, so it would take the test build in `dist/draft/` too, and without `--overwrite` it stops at the earlier
  packages `dist/` keeps.
- **The Azure-managed domain's limits** are 5 mails a minute and 10 an hour, as `mail_per_hour` assumed, and 20 status checks an
  hour, which the mail adapter never spends: it stops at the service's 202 (check 6).
