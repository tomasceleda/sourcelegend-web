output "base" {
  description = "The site's address: the product's SOURCELEGEND_RELEASE_URL."
  value       = local.base
}

output "dns" {
  description = "The two records the domain needs at the DNS provider (README, section 2a), made before the apply that sets it."
  # The verification id is published in DNS anyway.
  value = <<-EOT
    CNAME  ${var.domain == "" ? "<domain>" : var.domain}        ${azurerm_function_app_flex_consumption.site.default_hostname}   (DNS only, not proxied)
    TXT    asuid.${var.domain == "" ? "<domain>" : var.domain}  ${nonsensitive(azurerm_function_app_flex_consumption.site.custom_domain_verification_id)}
  EOT
}

output "upload" {
  description = "Uploads a release: <dist> is the product's dist/ folder, <version> the version just built. The package goes first, so a version file never names a package that isn't there yet."
  value       = <<-EOT
    az storage blob upload --auth-mode login --account-name ${azurerm_storage_account.files.name} -c ${azurerm_storage_container.releases.name} -f <dist>/sourcelegend-<version>.tar.gz -n sourcelegend-<version>.tar.gz
    az storage blob upload --auth-mode login --account-name ${azurerm_storage_account.files.name} -c ${azurerm_storage_container.releases.name} -f <dist>/install.sh -n install.sh --overwrite
    az storage blob upload --auth-mode login --account-name ${azurerm_storage_account.files.name} -c ${azurerm_storage_container.releases.name} -f <dist>/early.json -n early.json --overwrite
    az storage blob upload --auth-mode login --account-name ${azurerm_storage_account.files.name} -c ${azurerm_storage_container.releases.name} -f <dist>/latest.json -n latest.json --overwrite
  EOT
}

output "publish" {
  description = "Builds the Function's package and publishes it; run from the repository's root."
  value       = <<-EOT
    npm --prefix function run package
    az functionapp deployment source config-zip -g ${azurerm_resource_group.site.name} -n ${azurerm_function_app_flex_consumption.site.name} --src function/dist/site.zip
  EOT
}

# Without a domain the pages and mails use local.azure_base; Azure may give the app another host name.
check "base" {
  assert {
    condition     = "https://${azurerm_function_app_flex_consumption.site.default_hostname}" == local.azure_base
    error_message = "The app's host name is ${azurerm_function_app_flex_consumption.site.default_hostname}, not ${local.azure_base}: without a domain, links in pages and mails would be wrong. Set local.azure_base in main.tf to https://<that host name> and apply again."
  }
}
