terraform {
  required_version = ">= 1.5"
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 5.15"
    }
    # Only for what azurerm can't reach yet: the site-scoped certificate of a Flex Consumption app (domain.tf).
    azapi = {
      source  = "Azure/azapi"
      version = "~> 2.0"
    }
  }
}

provider "azapi" {
  subscription_id = var.subscription_id
}

provider "azurerm" {
  features {}
  subscription_id = var.subscription_id
  # The release account takes no keys, so Terraform reaches its data with the signed-in identity.
  storage_use_azuread = true
  # Since 5.0 the provider registers none on its own; a new subscription needs these.
  resource_providers_to_register = [
    "Microsoft.AlertsManagement",
    "Microsoft.Communication",
    "Microsoft.Insights",
    "Microsoft.OperationalInsights",
    "Microsoft.Storage",
    "Microsoft.Web",
  ]
}

# Whoever runs Terraform: given the right to upload releases.
data "azurerm_client_config" "current" {}

locals {
  group_name     = "${var.prefix}-site"
  files_account  = "${var.prefix}files"
  host_account   = "${var.prefix}host"
  plan_name      = "${var.prefix}-plan"
  app_name       = "${var.prefix}-site"
  mail_name      = "${var.prefix}-mail"
  email_name     = "${var.prefix}-email"
  workspace_name = "${var.prefix}-logs"
  insights_name  = "${var.prefix}-insights"
  role_name      = "${var.prefix}-mail-sender"

  # Azure's address for the app, which keeps answering for install lines made before the domain; outputs.tf checks it
  # against the app's real host name. The site's address, which the pages, mails and new releases use, is the domain once set.
  azure_base = "https://${local.app_name}.azurewebsites.net"
  base       = var.domain == "" ? local.azure_base : "https://${var.domain}"
}

resource "azurerm_resource_group" "site" {
  name     = local.group_name
  location = var.location
}
