#!/usr/bin/env bash
# Build the Vite site (with prerendered learning pages and 404.html), publish dist/
# to the website prefix in S3, then invalidate CloudFront.
#   SKIP_BUILD=1  reuse an existing dist/ (CI builds and tests in an earlier step).
set -euo pipefail

infra_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
repo_dir="$(cd -- "${infra_dir}/../.." && pwd)"
dist_dir="${repo_dir}/dist"

tf_output() { terraform -chdir="$infra_dir" output -raw "$1"; }

# CI provides these values without Terraform state; local runs read Terraform outputs.
bucket_name="${BUCKET_NAME:-$(tf_output bucket_name)}"
bucket_region="${BUCKET_REGION:-$(tf_output bucket_region)}"
website_prefix="${WEBSITE_PREFIX:-$(tf_output website_prefix)}"
distribution_id="${CLOUDFRONT_DISTRIBUTION_ID:-$(tf_output cloudfront_distribution_id)}"
website_url="${WEBSITE_URL:-$(tf_output website_url)}"

if [[ "${SKIP_BUILD:-0}" != "1" ]]; then
  (cd "$repo_dir" && npm run build:production)
fi
test -s "${dist_dir}/index.html"
test -s "${dist_dir}/404.html"

destination="s3://${bucket_name}/${website_prefix}"

# Hashed build files never change under the same name: cache them for a year.
# Old hashes are kept so pages still cached by browsers/CDN keep working.
if [[ -d "${dist_dir}/assets" ]]; then
  aws s3 sync "${dist_dir}/assets" "${destination}/assets" \
    --region "$bucket_region" --sse AES256 \
    --cache-control 'public,max-age=31536000,immutable'
fi

# Everything else (HTML, sitemap, icons, audio): short CDN cache, browsers revalidate.
# Uploaded after assets so new HTML never points at files that are not there yet.
# --delete removes pages that no longer exist (bucket versioning keeps a copy).
aws s3 sync "$dist_dir" "${destination}/" \
  --region "$bucket_region" --sse AES256 --delete \
  --exclude 'assets/*' --exclude '.DS_Store' \
  --cache-control 'public,max-age=0,s-maxage=60,must-revalidate'

invalidation_id="$(aws cloudfront create-invalidation \
  --distribution-id "$distribution_id" \
  --paths '/*' --query 'Invalidation.Id' --output text)"

aws cloudfront wait invalidation-completed \
  --distribution-id "$distribution_id" --id "$invalidation_id"

printf '%s\n' "$website_url"
