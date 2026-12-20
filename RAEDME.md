# Networking setup

## Request flow

```mermaid
flowchart TD
    Client --> FrontendCloudflare[Cloudflare]
    FrontendCloudflare --> FrontendProxy[Proxy]
    FrontendProxy --> FrontendRule[Rule]
    FrontendRule --> Amplify
    Amplify --> BackendCloudflare[Cloudflare]
    BackendCloudflare --> BackendProxy[Proxy]
    BackendProxy --> BackendRule[Rule]
    BackendRule --> AWS
    AWS --> Certificate[SSL Cert]
    Certificate --> LB[Load Balancer]
    LB --> ECS
```

## Domains and Cloudflare

Cloudflare manages DNS for `nzo.org.il`.

| Environment | Backend (ECS) | Frontend (Amplify) |
| --- | --- | --- |
| Production | `api.nzo.org.il` | `data.nzo.org.il` |
| Staging | `stage-api.nzo.org.il` | `stage-data.nzo.org.il` |

All four DNS records are **proxied through Cloudflare** (orange cloud). A Cloudflare WAF custom rule blocks requests to these hostnames when the visitor's IP address is not located in Israel.

## HTTPS

There are two separate TLS connections:

- **Visitor → Cloudflare:** Cloudflare provides the edge certificate for the public hostname.
- **Cloudflare → AWS:** The AWS service provides the origin certificate. The ALB uses certificates covering `api.nzo.org.il` and `stage-api.nzo.org.il`; Amplify manages certificates for the frontend custom domains.

Cloudflare's SSL/TLS encryption mode should be **Full (strict)** so it validates the AWS origin certificates. Keep certificate-validation DNS records **DNS only**, not proxied.

## Backend: ALB and ECS

Both backend hostnames point to an AWS Application Load Balancer (ALB). Its HTTPS listener uses host-header rules to **forward**, rather than redirect, requests to the corresponding production or staging ECS target group.

The ALB security group allows inbound HTTPS on port `443` only from Cloudflare's published IP ranges. Public inbound rules for ports `80` and `443` are removed, preventing ordinary clients from bypassing Cloudflare by connecting directly to the ALB.

- Check every security group attached to the ALB: their permissions are combined.
- Keep Cloudflare IP ranges up to date. Customer-managed prefix lists do not update automatically.
- ECS task security groups should allow application and health-check traffic from the ALB security group, not from Cloudflare IP ranges.
- ALB target-group health checks do not pass through Cloudflare. Deployment checks that call a public hostname are subject to the Cloudflare rules.

## Frontend: Amplify

Amplify hosts both frontends. Requests to their custom domains pass through Cloudflare before reaching Amplify.

**Limitation:** Cloudflare rules do not protect direct access through Amplify's default `*.amplifyapp.com` URLs. Restricting those URLs requires separate controls, such as AWS WAF on Amplify, which incurs additional charges.

## Verification and limitations

After changing DNS, WAF rules, certificates, or security groups, verify:

- **From Israel:** the frontends load and the APIs return their normal responses (`401` may be expected without authentication).
- **From outside Israel:** Cloudflare returns `403`; confirm the geo-block rule matched in Cloudflare Security Events.
- **Direct ALB access:** a fresh connection from outside Cloudflare's network times out.

Geo-blocking uses IP location, not nationality, and can be bypassed using an Israeli VPN. Cloudflare IP allowlisting permits Cloudflare's shared network; it does not authenticate requests as belonging to this Cloudflare zone. Keep backend authentication enabled.

External webhooks and CI/deployment checks originating outside Israel may also be blocked and need narrowly scoped exceptions.
