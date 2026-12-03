# The owner's domain on the Function app (README, section 2a), with Azure's free certificate. Nothing here while
# var.domain is empty. The DNS records must exist before an apply with the domain set: Azure checks them.
resource "azurerm_app_service_custom_hostname_binding" "domain" {
  count               = var.domain == "" ? 0 : 1
  hostname            = var.domain
  app_service_name    = azurerm_function_app_flex_consumption.site.name
  resource_group_name = azurerm_resource_group.site.name

  # The certificate's binding below sets these.
  lifecycle {
    ignore_changes = [ssl_state, thumbprint]
  }
}

# A Flex Consumption app keeps its certificates under the site (sites/certificates), which azurerm 5.15's
# azurerm_app_service_managed_certificate doesn't reach: Azure refuses it with "site scoped certificate feature enabled".
resource "azapi_resource" "certificate" {
  count     = var.domain == "" ? 0 : 1
  type      = "Microsoft.Web/sites/certificates@2025-03-01"
  name      = var.domain
  parent_id = azurerm_function_app_flex_consumption.site.id
  location  = azurerm_resource_group.site.location
  body = {
    properties = {
      canonicalName          = var.domain
      serverFarmId           = azurerm_service_plan.site.id
      domainValidationMethod = "http-token"
    }
  }
  response_export_values = ["properties.thumbprint"]
  depends_on             = [azurerm_app_service_custom_hostname_binding.domain]
}

resource "azapi_update_resource" "domain_tls" {
  count       = var.domain == "" ? 0 : 1
  type        = "Microsoft.Web/sites/hostNameBindings@2025-03-01"
  resource_id = azurerm_app_service_custom_hostname_binding.domain[0].id
  body = {
    properties = {
      sslState   = "SniEnabled"
      thumbprint = azapi_resource.certificate[0].output.properties.thumbprint
    }
  }
}
