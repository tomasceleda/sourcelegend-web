resource "azurerm_communication_service" "mail" {
  name                = local.mail_name
  resource_group_name = azurerm_resource_group.site.name
  data_location       = var.data_location
}

resource "azurerm_email_communication_service" "mail" {
  name                = local.email_name
  resource_group_name = azurerm_resource_group.site.name
  data_location       = var.data_location
}

# The Azure-managed domain needs no DNS; the owner's own domain needs its DNS records verified before it sends.
resource "azurerm_email_communication_service_domain" "mail" {
  name              = var.sender_domain == "" ? "AzureManagedDomain" : var.sender_domain
  email_service_id  = azurerm_email_communication_service.mail.id
  domain_management = var.sender_domain == "" ? "AzureManaged" : "CustomerManaged"
}

resource "azurerm_communication_service_email_domain_association" "mail" {
  communication_service_id = azurerm_communication_service.mail.id
  email_service_domain_id  = azurerm_email_communication_service_domain.mail.id
}

# Sending mail with an Entra identity takes these three actions; no built-in role is this narrow.
resource "azurerm_role_definition" "mail_sender" {
  name        = local.role_name
  scope       = azurerm_resource_group.site.id
  description = "Sends mail through the SourceLegend site's Communication Services resource."
  permissions {
    actions = [
      "Microsoft.Communication/CommunicationServices/Read",
      "Microsoft.Communication/CommunicationServices/Write",
      "Microsoft.Communication/EmailServices/write",
    ]
  }
  assignable_scopes = [azurerm_resource_group.site.id]
}

resource "azurerm_role_assignment" "app_mail" {
  scope                            = azurerm_communication_service.mail.id
  role_definition_id               = azurerm_role_definition.mail_sender.role_definition_resource_id
  principal_id                     = local.app_identity
  principal_type                   = "ServicePrincipal"
  skip_service_principal_aad_check = true
}
