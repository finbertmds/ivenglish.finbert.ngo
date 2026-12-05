# Triển khai ivenglish.finbert.ngo (S3 + CloudFront, DNS trên Cloudflare)

Stack Terraform riêng cho site Vite ở root repo:

- **S3** `ivenglish.finbert.ngo` (ap-southeast-2): bucket private mới, chỉ CloudFront (OAC) đọc được prefix `website/`. Versioning bật, phiên bản cũ hết hạn sau 30 ngày.
- **ACM** (us-east-1) cho `ivenglish.finbert.ngo`, xác thực DNS tự động bằng CNAME trong zone Cloudflare `finbert.ngo`.
- **CloudFront**: HTTPS, HTTP/2+3, function `routing` thêm `/` cuối và map `…/` → `…/index.html`, lỗi 403/404 trả `404.html` prerender.
- **Cloudflare**: CNAME `ivenglish` → CloudFront (DNS only, không proxy), bật bằng `manage_website_dns`.
- **IAM policy** `ivenglish-finbert-ngo-deploy`: quyền tối thiểu để CI upload và invalidate.

Stack này **độc lập** với stack `finbert.ngo` (bucket, distribution, state khác nhau). State cũ bị copy nhầm từ finbert.ngo đã được chuyển sang `backups/copied-from-finbert-ngo/` — đừng dùng lại nó ở đây.

## 1. Chuẩn bị

- Terraform ≥ 1.5, AWS CLI v2 đăng nhập được vào account chứa finbert.ngo, Node theo `package.json`.
- Cloudflare API token quyền **Zone → DNS → Edit** cho zone `finbert.ngo` (có thể dùng lại token của finbert.ngo).
- `terraform.tfvars` (copy từ `terraform.tfvars.example`) có `cloudflare_zone_id` của zone `finbert.ngo`.

```bash
read -r -s -p 'Cloudflare API token: ' CLOUDFLARE_API_TOKEN; printf '\n'; export CLOUDFLARE_API_TOKEN
```

## 2. Tạo hạ tầng

```bash
cd infra/ivenglish.finbert.ngo
terraform init
terraform plan -out=deploy.tfplan
terraform apply deploy.tfplan
```

Plan lần đầu chỉ được **tạo mới** (bucket, ACM, CNAME validation, CloudFront, policy). Nếu thấy destroy/replace resource nào của finbert.ngo thì dừng lại: state đang sai.

## 3. Publish thử và kiểm tra trước khi trỏ DNS

```bash
bash publish.sh        # npm run build:production → S3 → invalidate
curl -sI "https://$(terraform output -raw cloudfront_domain_name)/" | head -1
```

`build:production` đọc `.env.production` (`VITE_SITE_URL=https://ivenglish.finbert.ngo`) và chạy `seo:check --require-indexable`.

## 4. Trỏ domain trên Cloudflare

Đặt `manage_website_dns = true` trong `terraform.tfvars`, rồi `terraform apply`. Terraform tạo CNAME `ivenglish.finbert.ngo` → `dxxxx.cloudfront.net`, **DNS only** (proxy cam sẽ làm hỏng TLS/ACM của CloudFront). Nếu record `ivenglish` đã có sẵn trên Cloudflare, xóa nó hoặc `terraform import` trước khi apply.

Kiểm tra: `curl -sI https://ivenglish.finbert.ngo/` trả `200`, `curl -sI https://ivenglish.finbert.ngo/verbs` trả `301` → `/verbs/`.

## 5. GitHub Actions (`.github/workflows/publish.yml`)

Workflow chạy khi push vào `main` (thay đổi ở `src/`, `public/`, `scripts/`, config build…) hoặc bấm *Run workflow*: `npm ci` → `npm test` → `npm run build:production` → `publish.sh` (`SKIP_BUILD=1`).

Thiết lập một lần trong **Settings → Secrets and variables → Actions**:

| Loại | Tên | Giá trị |
| --- | --- | --- |
| Secret | `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` (tùy chọn `AWS_SESSION_TOKEN`) | Access key của IAM user deploy |
| Variable | `CLOUDFRONT_DISTRIBUTION_ID` | `terraform output -raw cloudfront_distribution_id` |
| Variable (tùy chọn) | `BUCKET_NAME`, `BUCKET_REGION` | Mặc định `ivenglish.finbert.ngo`, `ap-southeast-2` |

IAM user deploy cần policy `terraform output -raw deploy_policy_arn`. Đặt `deploy_iam_user = "<tên user>"` trong tfvars để Terraform tự gắn, hoặc gắn thủ công. Nên dùng user riêng cho repo này thay vì dùng chung user deploy của finbert.ngo.

```bash
gh variable set CLOUDFRONT_DISTRIBUTION_ID --body "$(terraform output -raw cloudfront_distribution_id)"
```

## Ghi chú

- `publish.sh` sync `assets/` (hash) với cache 1 năm và giữ file cũ; phần còn lại cache CDN 60s và `--delete` trang không còn tồn tại.
- Audio `public/audio/words` chỉ dùng local và không có trong `dist` trừ khi build với `VITE_INCLUDE_AUDIO=1`.
- State để local (`terraform.tfstate`, đã gitignore). Sao lưu nó; khi làm nhóm chuyển sang backend S3 riêng.
- Bucket có `prevent_destroy`; muốn xóa site phải bỏ dòng đó và làm rỗng bucket trước.
