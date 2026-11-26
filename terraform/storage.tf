# The release account: no anonymous read and no keys. The Function hands out links signed with its own identity.
resource "azurerm_storage_account" "files" {
  name                            = local.files_account
  resource_group_name             = azurerm_resource_group.site.name
  location                        = azurerm_resource_group.site.location
  account_tier                    = "Standard"
  account_replication_type        = "LRS"
  min_tls_version                 = "TLS1_2"
  shared_access_key_enabled       = false
  allow_nested_items_to_be_public = false
  default_to_oauth_authentication = true
}

resource "azurerm_storage_container" "releases" {
  name                  = "releases"
  storage_account_id    = azurerm_storage_account.files.id
  container_access_type = "private"
}

resource "azurerm_storage_table" "people" {
  name               = "people"
  storage_account_id = azurerm_storage_account.files.id
}

resource "azurerm_storage_table" "pending" {
  name               = "pending"
  storage_account_id = azurerm_storage_account.files.id
}

locals {
  app_identity = azurerm_function_app_flex_consumption.site.identity[0].principal_id
}

# The Function's identity: asks for the delegation key that signs a download link...
resource "azurerm_role_assignment" "app_delegator" {
  scope                            = azurerm_storage_account.files.id
  role_definition_name             = "Storage Blob Delegator"
  principal_id                     = local.app_identity
  principal_type                   = "ServicePrincipal"
  skip_service_principal_aad_check = true
}

# ...reads the release files...
resource "azurerm_role_assignment" "app_releases" {
  scope                            = azurerm_storage_container.releases.id
  role_definition_name             = "Storage Blob Data Reader"
  principal_id                     = local.app_identity
  principal_type                   = "ServicePrincipal"
  skip_service_principal_aad_check = true
}

# ...and reads and writes the two tables.
resource "azurerm_role_assignment" "app_tables" {
  for_each                         = { people = azurerm_storage_table.people, pending = azurerm_storage_table.pending }
  scope                            = each.value.resource_manager_id
  role_definition_name             = "Storage Table Data Contributor"
  principal_id                     = local.app_identity
  principal_type                   = "ServicePrincipal"
  skip_service_principal_aad_check = true
}

# Whoever runs Terraform may upload a release.
resource "azurerm_role_assignment" "owner_releases" {
  scope                = azurerm_storage_container.releases.id
  role_definition_name = "Storage Blob Data Contributor"
  principal_id         = data.azurerm_client_config.current.object_id
}
