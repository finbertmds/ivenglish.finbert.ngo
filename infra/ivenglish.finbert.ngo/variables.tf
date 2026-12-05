variable "bucket_name" {
  description = "Private S3 bucket created for this site."
  type        = string
  default     = "ivenglish.finbert.ngo"
}

variable "bucket_region" {
  description = "Region of the website bucket."
  type        = string
  default     = "ap-southeast-2"
}

variable "cloudflare_zone_id" {
  description = "Zone ID of the finbert.ngo zone in Cloudflare; supply via TF_VAR_cloudflare_zone_id or tfvars."
  type        = string

  validation {
    condition     = can(regex("^[a-fA-F0-9]{32}$", var.cloudflare_zone_id))
    error_message = "Cloudflare zone ID must be the 32-character hexadecimal Zone ID, not the account ID or domain name."
  }
}

variable "deploy_iam_user" {
  description = "Existing IAM user whose access keys GitHub Actions uses; the deploy policy is attached to it. Empty: only create the policy."
  type        = string
  default     = ""
}

variable "domain_name" {
  description = "Hostname served by CloudFront (a subdomain inside the Cloudflare zone)."
  type        = string
  default     = "ivenglish.finbert.ngo"
}

variable "manage_website_dns" {
  description = "Manage the website CNAME in Cloudflare. Enable after publishing and testing CloudFront; keep enabled thereafter."
  type        = bool
  default     = false
}

variable "noncurrent_version_days" {
  description = "Days to keep replaced or deleted object versions."
  type        = number
  default     = 30
}

variable "price_class" {
  description = "CloudFront price class."
  type        = string
  default     = "PriceClass_All"
}

variable "website_prefix" {
  description = "S3 prefix containing the entire public build; CloudFront may read only this prefix."
  type        = string
  default     = "website"

  validation {
    condition     = can(regex("^[a-zA-Z0-9][a-zA-Z0-9_-]*$", var.website_prefix))
    error_message = "Use a non-empty single prefix containing only letters, digits, underscores or hyphens, starting with a letter or digit."
  }
}
