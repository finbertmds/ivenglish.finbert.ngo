provider "aws" {
  region = var.bucket_region

  default_tags {
    tags = {
      Project   = "ivenglish-finbert-ngo"
      ManagedBy = "Terraform"
    }
  }
}

provider "aws" {
  alias  = "certificate"
  region = "us-east-1"
}

# Read the token from CLOUDFLARE_API_TOKEN; never store it in Terraform files.
provider "cloudflare" {}
