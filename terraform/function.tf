locals {
  # A provider whose client id is empty is left out: no sign-in, no button.
  client_ids = { github = var.github_client_id, google = var.google_client_id, aad = var.microsoft_client_id }
  secrets    = { github = var.github_client_secret, google = var.google_client_secret, aad = var.microsoft_client_secret }
  secret_settings = {
    github = "GITHUB_PROVIDER_AUTHENTICATION_SECRET"
    google = "GOOGLE_PROVIDER_AUTHENTICATION_SECRET"
    aad    = "MICROSOFT_PROVIDER_AUTHENTICATION_SECRET"
  }
  providers = [for p in ["github", "google", "aad"] : p if local.client_ids[p] != ""]
  # Installs, updates and update checks reported to Google Analytics, anonymous (README, section 3a); only with a secret.
  ga_settings = var.ga_api_secret == "" ? {} : { GA_MEASUREMENT_ID = var.ga_measurement_id, GA_API_SECRET = var.ga_api_secret }
}

# The Functions host's own storage: its leases and the deployed package, no data of the site's.
resource "azurerm_storage_account" "host" {
  name                            = local.host_account
  resource_group_name             = azurerm_resource_group.site.name
  location                        = azurerm_resource_group.site.location
  account_tier                    = "Standard"
  account_replication_type        = "LRS"
  min_tls_version                 = "TLS1_2"
  allow_nested_items_to_be_public = false
}

resource "azurerm_storage_container" "package" {
  name                  = "package"
  storage_account_id    = azurerm_storage_account.host.id
  container_access_type = "private"
}

resource "azurerm_service_plan" "site" {
  name                = local.plan_name
  resource_group_name = azurerm_resource_group.site.name
  location            = azurerm_resource_group.site.location
  os_type             = "Linux"
  sku_name            = "FC1"
}

resource "azurerm_function_app_flex_consumption" "site" {
  name                = local.app_name
  resource_group_name = azurerm_resource_group.site.name
  location            = azurerm_resource_group.site.location
  service_plan_id     = azurerm_service_plan.site.id
  https_only          = true

  storage_container_type      = "blobContainer"
  storage_container_endpoint  = "${azurerm_storage_account.host.primary_blob_endpoint}${azurerm_storage_container.package.name}"
  storage_authentication_type = "StorageAccountConnectionString"
  storage_access_key          = azurerm_storage_account.host.primary_access_key
  runtime_name                = "node"
  runtime_version             = "24"

  identity {
    type = "SystemAssigned"
  }

  # The settings config.ts reads, and each configured provider's secret under its setting name.
  app_settings = merge({
    SITE_BASE                   = local.base
    SUPPORT_EMAIL               = var.support_email
    PROVIDERS                   = join(",", local.providers)
    STORAGE_ACCOUNT             = azurerm_storage_account.files.name
    CONTAINER                   = azurerm_storage_container.releases.name
    MAIL_ENDPOINT               = "https://${azurerm_communication_service.mail.hostname}"
    MAIL_SENDER                 = "DoNotReply@${azurerm_email_communication_service_domain.mail.from_sender_domain}"
    MAIL_PER_HOUR               = tostring(var.mail_per_hour)
    AzureWebJobsDisableHomepage = "true"
  }, { for p in local.providers : local.secret_settings[p] => local.secrets[p] }, local.ga_settings)

  site_config {
    # The provider writes it as the setting APPLICATIONINSIGHTS_CONNECTION_STRING.
    application_insights_connection_string = azurerm_application_insights.site.connection_string
    minimum_tls_version                    = "1.2"
  }

  # Enabled even with no provider configured: the module then still strips a client-sent x-ms-client-principal.
  auth_settings_v2 {
    auth_enabled           = true
    require_authentication = false
    unauthenticated_action = "AllowAnonymous"

    dynamic "github_v2" {
      for_each = contains(local.providers, "github") ? [var.github_client_id] : []
      content {
        client_id                  = github_v2.value
        client_secret_setting_name = local.secret_settings.github
        login_scopes               = ["user:email"]
      }
    }

    dynamic "google_v2" {
      for_each = contains(local.providers, "google") ? [var.google_client_id] : []
      content {
        client_id                  = google_v2.value
        client_secret_setting_name = local.secret_settings.google
      }
    }

    dynamic "active_directory_v2" {
      for_each = contains(local.providers, "aad") ? [var.microsoft_client_id] : []
      content {
        client_id                  = active_directory_v2.value
        client_secret_setting_name = local.secret_settings.aad
        tenant_auth_endpoint       = "https://login.microsoftonline.com/common/v2.0"
      }
    }

    login {
      token_store_enabled = true
    }
  }

  lifecycle {
    # Azure adds this tag on its own to link the app to Application Insights in the portal.
    ignore_changes = [tags["hidden-link: /app-insights-resource-id"]]

    # A client id without its secret would show a button whose sign-in fails. Whether a secret is empty isn't secret.
    precondition {
      condition     = alltrue([for p in local.providers : nonsensitive(local.secrets[p] != "")])
      error_message = "A provider has its client id set but its client secret empty. Fill in both in terraform.tfvars, or empty both to leave the provider out."
    }
  }
}
