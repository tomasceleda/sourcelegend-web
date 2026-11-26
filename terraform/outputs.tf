output "base" {
  description = "The site's address: the product's CODESTORY_RELEASE_URL."
  value       = "https://${azurerm_function_app_flex_consumption.site.default_hostname}"
}

output "upload" {
  description = "Uploads a release: <dist> is the product's dist/ folder, <version> the version just built. The package goes first, so a version file never names a package that isn't there yet."
  value       = <<-EOT
    az storage blob upload --auth-mode login --account-name ${azurerm_storage_account.files.name} -c ${azurerm_storage_container.releases.name} -f <dist>/codestory-<version>.tar.gz -n codestory-<version>.tar.gz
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

# The pages and mails use local.base; Azure may give the app another host name.
check "base" {
  assert {
    condition     = "https://${azurerm_function_app_flex_consumption.site.default_hostname}" == local.base
    error_message = "The app's host name is ${azurerm_function_app_flex_consumption.site.default_hostname}, but SITE_BASE is ${local.base}: links in pages and mails would be wrong. Set local.base in main.tf to the output base and apply again."
  }
}
