resource "azurerm_log_analytics_workspace" "site" {
  name                = local.workspace_name
  resource_group_name = azurerm_resource_group.site.name
  location            = azurerm_resource_group.site.location
  sku                 = "PerGB2018"
  retention_in_days   = var.retention_days
}

# IP addresses are left on Azure's defaults (user decision, 2026-11-21): no masking setting here.
resource "azurerm_application_insights" "site" {
  name                = local.insights_name
  resource_group_name = azurerm_resource_group.site.name
  location            = azurerm_resource_group.site.location
  workspace_id        = azurerm_log_analytics_workspace.site.id
  application_type    = "Node.JS"
}

locals {
  # The saved searches, over the custom events the Function sends. A query without its own time filter takes the
  # time range picked in the portal.
  searches = {
    installs-per-day = {
      title = "Installs per day"
      query = <<-KQL
        AppEvents
        | where Name == "install"
        | extend id = tostring(Properties.id)
        | summarize installs = count(), installations = dcountif(id, isnotempty(id)) by day = bin(TimeGenerated, 1d)
        | order by day desc
      KQL
    }
    downloads-per-version = {
      title = "Downloads per version"
      query = <<-KQL
        AppEvents
        | where Name == "download"
        | summarize downloads = count() by file = tostring(Properties.file)
        | order by downloads desc
      KQL
    }
    checks-per-day-and-version = {
      title = "Update checks per day and version"
      query = <<-KQL
        AppEvents
        | where Name == "check"
        | extend id = tostring(Properties.id), version = tostring(Properties.v)
        | summarize checks = count(), installations = dcountif(id, isnotempty(id)) by day = bin(TimeGenerated, 1d), version
        | order by day desc, version desc
      KQL
    }
    installations-seen-7-days = {
      title = "Installations seen in 7 days"
      query = <<-KQL
        AppEvents
        | where TimeGenerated > ago(7d)
        | extend id = tostring(Properties.id)
        | where isnotempty(id)
        | summarize installations = dcount(id)
      KQL
    }
    installs-per-tag = {
      title = "Installs and last seen per tag"
      query = <<-KQL
        AppEvents
        | where Name in ("install", "check", "download")
        | extend ref = tostring(Properties.ref), id = tostring(Properties.id)
        | where isnotempty(ref)
        | summarize installs = countif(Name == "install"), installations = dcountif(id, isnotempty(id)), last_seen = max(TimeGenerated) by ref
        | order by last_seen desc
      KQL
    }
    views-per-page-per-day = {
      title = "Views per page per day"
      query = <<-KQL
        AppEvents
        | where Name == "page"
        | summarize views = count() by day = bin(TimeGenerated, 1d), page = tostring(Properties.page)
        | order by day desc, views desc
      KQL
    }
    registrations-per-day = {
      title = "Registrations per day"
      query = <<-KQL
        AppEvents
        | where Name == "registered"
        | summarize registrations = count() by day = bin(TimeGenerated, 1d), provider = tostring(Properties.provider)
        | order by day desc
      KQL
    }
  }
}

resource "azurerm_log_analytics_saved_search" "site" {
  for_each                   = local.searches
  name                       = "sourcelegend-${each.key}"
  log_analytics_workspace_id = azurerm_log_analytics_workspace.site.id
  category                   = "SourceLegend"
  display_name               = each.value.title
  query                      = each.value.query
}
