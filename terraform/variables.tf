variable "subscription_id" {
  description = "The Azure subscription that pays for the site."
  type        = string
}

variable "location" {
  description = "The Azure region, for example westeurope. It must offer the Flex Consumption plan."
  type        = string
}

variable "data_location" {
  description = "Where Communication Services keeps its data at rest, for example Europe or United States."
  type        = string
  default     = "Europe"
  validation {
    condition = contains([
      "Africa", "Asia Pacific", "Australia", "Brazil", "Canada", "Europe", "France", "Germany", "India", "Japan", "Korea",
      "Norway", "Switzerland", "UAE", "UK", "usgov", "United States",
    ], var.data_location)
    error_message = "The data_location must be one Communication Services accepts, for example Europe or United States."
  }
}

variable "prefix" {
  description = "The start of every name, 3 to 12 lowercase letters and digits. The site is https://<prefix>-site.azurewebsites.net."
  type        = string
  validation {
    condition     = can(regex("^[a-z0-9]{3,12}$", var.prefix))
    error_message = "The prefix must be 3 to 12 lowercase letters and digits."
  }
}

variable "domain" {
  description = "The owner's domain for the site, for example sourcelegend.ai; empty keeps https://<prefix>-site.azurewebsites.net alone."
  type        = string
  default     = ""
  validation {
    condition     = var.domain == "" || can(regex("^([a-z0-9]([a-z0-9-]*[a-z0-9])?\\.)+[a-z]{2,}$", var.domain))
    error_message = "The domain must be a lowercase host name such as sourcelegend.ai, with no https:// and no slash, or empty."
  }
}

variable "support_email" {
  description = "The address the page names for support and for removing a registration."
  type        = string
  validation {
    condition     = strcontains(var.support_email, "@")
    error_message = "The support_email must be an email address."
  }
}

variable "github_client_id" {
  description = "The GitHub OAuth app's client id; empty leaves GitHub out."
  type        = string
  default     = ""
}

variable "github_client_secret" {
  description = "The GitHub OAuth app's client secret."
  type        = string
  default     = ""
  sensitive   = true
}

variable "google_client_id" {
  description = "The Google OAuth client's id; empty leaves Google out."
  type        = string
  default     = ""
}

variable "google_client_secret" {
  description = "The Google OAuth client's secret."
  type        = string
  default     = ""
  sensitive   = true
}

variable "microsoft_client_id" {
  description = "The Microsoft Entra app registration's client id; empty leaves Microsoft out."
  type        = string
  default     = ""
}

variable "microsoft_client_secret" {
  description = "The Microsoft Entra app registration's client secret."
  type        = string
  default     = ""
  sensitive   = true
}

variable "ga_measurement_id" {
  description = "The GA4 web stream's measurement id that installs, updates and update checks are reported to."
  type        = string
  default     = "G-QBX396QR4R"
  validation {
    condition     = can(regex("^G-[A-Z0-9]+$", var.ga_measurement_id))
    error_message = "ga_measurement_id is a GA4 measurement id such as G-ABC123."
  }
}

variable "ga_api_secret" {
  description = "A Measurement Protocol API secret of that stream; empty sends nothing to Google Analytics from the Function."
  type        = string
  default     = ""
  sensitive   = true
}

variable "sender_domain" {
  description = "The owner's own mail domain; empty uses the Azure-managed one, which needs no DNS."
  type        = string
  default     = ""
}

variable "retention_days" {
  description = "How many days Log Analytics keeps the events."
  type        = number
  default     = 365
  validation {
    condition     = var.retention_days >= 30 && var.retention_days <= 730
    error_message = "The retention_days must be from 30 to 730."
  }
}

variable "mail_per_hour" {
  description = "The most confirmation mails the site sends in an hour, all addresses together."
  type        = number
  default     = 10
  validation {
    condition     = var.mail_per_hour >= 1 && floor(var.mail_per_hour) == var.mail_per_hour
    error_message = "The mail_per_hour must be a whole number above 0."
  }
}
