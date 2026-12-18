# StromeX MCP — last run

Ran: 2026-12-18T17:20:28Z
Doctor outcome: success
GitHub write outcome: success
Cloudflare write outcome: success
Neon write outcome: success
Vercel write outcome: success
Resend write outcome: success
Clerk write outcome: success
OpenAI write outcome: failure

## doctor
```
StromeX Enterprise MCP 1.0.0 — doctor

State directory   /home/runner/.stromex-mcp
Audit log         /home/runner/.stromex-mcp/audit.jsonl
Protected ops     approval
Read-only         false
Spending          disabled
Protected patterns 15 (see stromex.policy.describe)

Credentials
  ✓ cloudflare  CLOUDFLARE_API_TOKEN=env:9b74cb0e8f00
  ✓ github      GITHUB_TOKEN=env:56d166a7ff99
  ✓ neon        NEON_API_KEY=env:865808907697
  ✓ vercel      VERCEL_TOKEN=env:1a1f5cfb7195
  ✓ clerk       CLERK_SECRET_KEY=env:aa9db8c80ade
  ✓ resend      RESEND_API_KEY=env:26dee232ef8d
  ✗ brevo       not configured — missing BREVO_API_KEY
      needed to manage contacts, lists, campaigns and transactional email
  ✓ openai      OPENAI_API_KEY=env:edd5edfe3874

Live checks (one authenticated read each)
  ✓ cloudflare    779ms  1 account(s) visible
  ✓ github        236ms  authenticated as ahmadsulaimiy1
  ✓ neon          165ms  3 project(s) visible
  ✓ vercel        178ms  1 project(s) in the first page
  ✓ clerk         345ms  1 user(s)
  ✓ resend        144ms  2 sending domain(s)
  ✓ openai        781ms  95 model(s) visible; default gpt-5

All configured providers answered.
```

## call github.variable.put
```
{"ts":"2026-12-18T17:20:21.379Z","level":"info","msg":"server assembled","providers":["github"],"tools":37,"protectedOperations":"approval","readOnly":false,"spending":false}
{
  "tool": "github.variable.put",
  "provider": "github",
  "operation": "variable.put",
  "operationClass": "write",
  "dryRun": false,
  "requestId": "req_a2ba90dcb0224d359580",
  "durationMs": 443,
  "ok": true,
  "summary": "Updated variable STROMEX_MCP_LAST_AUTONOMOUS_RUN",
  "data": {
    "name": "STROMEX_MCP_LAST_AUTONOMOUS_RUN",
    "created": false
  },
  "auditSeq": 1
}
```

## call cloudflare.kv.namespace.create / cloudflare.kv.value.put
```
{
  "tool": "cloudflare.kv.namespace.list",
  "provider": "cloudflare",
  "operation": "kv.namespace.list",
  "operationClass": "read",
  "dryRun": false,
  "requestId": "req_a91b29c8ec34448aa98b",
  "durationMs": 523,
  "ok": true,
  "summary": "1 KV namespaces",
  "data": {
    "count": 1,
    "items": [
      {
        "id": "f471971a426e4059ade21256c5aaad3f",
        "title": "stromex-mcp-proof",
        "supports_url_encoding": true
      }
    ]
  },
  "auditSeq": 2
}

Namespace stromex-mcp-proof already exists (f471971a426e4059ade21256c5aaad3f) from an earlier run; reusing it instead of creating a duplicate.

{
  "tool": "cloudflare.kv.value.put",
  "provider": "cloudflare",
  "operation": "kv.value.put",
  "operationClass": "write",
  "dryRun": false,
  "requestId": "req_1d151aa0a5e74b04be0d",
  "durationMs": 903,
  "ok": true,
  "summary": "Wrote KV key last_autonomous_run",
  "auditSeq": 3
}
```

## call neon.branch.create
```
{
  "tool": "neon.branch.list",
  "provider": "neon",
  "operation": "branch.list",
  "operationClass": "read",
  "dryRun": false,
  "requestId": "req_ee708b39b3e641008db9",
  "durationMs": 215,
  "ok": true,
  "summary": "2 branches",
  "data": {
    "count": 2,
    "items": [
      {
        "id": "br-purple-base-zayzqzt8",
        "name": "production",
        "default": true,
        "protected": false,
        "created_at": "2026-07-27T10:52:19Z",
        "current_state": "ready"
      },
      {
        "id": "br-cool-rice-zat7ruen",
        "name": "stromex-mcp-proof",
        "parent_id": "br-purple-base-zayzqzt8",
        "default": false,
        "protected": false,
        "created_at": "2026-09-10T00:59:19Z",
        "current_state": "archived"
      }
    ]
  },
  "auditSeq": 4
}

Branch stromex-mcp-proof already exists (br-cool-rice-zat7ruen) from an earlier run -- the create-write was already proven then, and is deliberately not repeated every 6 hours to avoid BRANCH_ALREADY_EXISTS and unbounded branch accumulation.
```

## call vercel.env.set
```
{"ts":"2026-12-18T17:20:24.610Z","level":"info","msg":"server assembled","providers":["vercel"],"tools":30,"protectedOperations":"approval","readOnly":false,"spending":false}
{
  "tool": "vercel.env.set",
  "provider": "vercel",
  "operation": "env.set",
  "operationClass": "write",
  "dryRun": false,
  "requestId": "req_b81c90c5ad174c89a730",
  "durationMs": 235,
  "ok": true,
  "summary": "Set STROMEX_MCP_LAST_AUTONOMOUS_RUN on prj_42YG9LlfYzxjW0st9hN4h6k0ZHtv for preview",
  "data": {
    "key": "STROMEX_MCP_LAST_AUTONOMOUS_RUN",
    "target": [
      "preview"
    ],
    "result": {
      "created": {
        "type": "encrypted",
        "value": "eyJ2IjoidjIiLCJjIjoiT25CZXdhT0JVeCtBd2R6SW56ZDlYYVNLWHhTK0E3NHlPZlZQSUo2L3YrZFdjeUZvakh6VFpDcXFZMlByNW96d2s1OFpwYitnVWx4Rmd6ZWZzcXNXS2ppL05DanBKZUp5SHozN1dPVEhhako0M05HTW0wY1lreWlSdHZyL3g0b1lUb21GRnc9PSIsImsiOlsxODQsMSwyLDMsMCwxMjAsMTA3LDExOSwxNTMsMjMsMjIzLDExNywxODMsMTIwLDU3LDE5NiwxMSwyOCwyNDksMTE5LDEwNCwyMTMsMTY5LDE2MSwxNDEsMTQyLDk5LDY1LDQ5LDIxMiwzMCwxOTksOTcsMjA0LDIxOCw3NywxMDUsMTc5LDEsMjE5LDExNiw0NSwxNjEsMTQsMTg3LDMsNTEsMzMsMTU4LDEwMSwxNTEsMTEwLDI0MCwxMTAsMTEyLDAsMCwwLDEyNiw0OCwxMjQsNiw5LDQyLDEzNCw3MiwxMzQsMjQ3LDEzLDEsNyw2LDE2MCwxMTEsNDgsMTA5LDIsMSwwLDQ4LDEwNCw2LDksNDIsMTM0LDcyLDEzNCwyNDcsMTMsMSw3LDEsNDgsMzAsNiw5LDk2LDEzNCw3MiwxLDEwMSwzLDQsMSw0Niw0OCwxNyw0LDEyLDk0LDE2MCwxMTAsMTc5LDE0MSwyMTcsMCwxMDUsNTAsNDMsMjE5LDE0NCwyLDEsMTYsMTI4LDU5LDIzMywyMSwxODEsMTI3LDE3MCwzNiwyNTUsMjA2LDEwNCwxNTUsMTEzLDE2MCwxNzUsMjksNTYsOTAsMTUsMjEwLDE3NCw3MSw1OSwxMTEsMTgsMjE0LDk2LDEwNSwyNDQsMjUwLDIyNCwxMDEsMTY5LDIyMywxNzUsMTgzLDE1NywzNywxODIsNTIsMTYyLDEyMCw2OSwxOTcsMjQ2LDIwMSwxMjIsMzQsMjE1LDgxLDEzNywxNSwxMTUsMTg4LDEsNTQsMjIzLDE3NywyNDksMTg4LDE0NV19",
        "target": [
          "preview"
        ],
        "configurationId": null,
        "id": "YL11dEFjlYIt2Jlh",
        "key": "STROMEX_MCP_LAST_AUTONOMOUS_RUN",
        "createdAt": 1789001960668,
        "updatedAt": 1797614424777,
        "createdBy": "TSBilVo4Aio3S07lQy6Mym3M",
        "updatedBy": "TSBilVo4Aio3S07lQy6Mym3M"
      },
      "failed": []
    }
  },
  "auditSeq": 5
}
```

## call resend.email.send
```
{"ts":"2026-12-18T17:20:25.123Z","level":"info","msg":"server assembled","providers":["resend"],"tools":24,"protectedOperations":"approval","readOnly":false,"spending":false}
{
  "tool": "resend.email.send",
  "provider": "resend",
  "operation": "email.send",
  "operationClass": "write",
  "dryRun": false,
  "requestId": "req_263489af066044078f3f",
  "durationMs": 107,
  "ok": true,
  "summary": "Sent \"StromeX MCP -- autonomous write proof\" to ahmadbinibrohim@gmail.com",
  "data": {
    "id": "01a28a2b-5475-70a3-9671-83846009291a"
  },
  "auditSeq": 6
}
```

## call clerk.invitation.create / clerk.invitation.revoke
```
{
  "tool": "clerk.invitation.list",
  "provider": "clerk",
  "operation": "invitation.list",
  "operationClass": "read",
  "dryRun": false,
  "requestId": "req_478502850bae4752b4a2",
  "durationMs": 170,
  "ok": true,
  "summary": "Invitations",
  "data": [],
  "auditSeq": 7
}

{
  "tool": "clerk.invitation.create",
  "provider": "clerk",
  "operation": "invitation.create",
  "operationClass": "write",
  "dryRun": false,
  "requestId": "req_fa1bad395f544e86bed3",
  "durationMs": 191,
  "ok": true,
  "summary": "Invited ahmadbinibrohim+stromexmcpproof@gmail.com",
  "data": {
    "object": "invitation",
    "id": "inv_3NejSVvckShLcku0LadW9wAf0CK",
    "email_address": "ahmadbinibrohim+stromexmcpproof@gmail.com",
    "public_metadata": {},
    "status": "pending",
    "url": "https://clerk.worldwencollege.co.uk/v1/tickets/accept?ticket=eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJlaXMiOjI1OTIwMDAsImV4cCI6MTgwMDIwNjQyNiwiaWlkIjoiaW5zXzNIelZ2a0M1c09zdHU5SHRpOGQ4NXF5bmhhcCIsInNpZCI6Imludl8zTmVqU1Z2Y2tTaExja3UwTGFkVzl3QWYwQ0siLCJzdCI6Imludml0YXRpb24ifQ.RRhaXOiEt5am5HgRdygvoZW45ogdhX4hhOYlWfMNzFBBUhNbn8KB2BPB9ayS1u5VeyCGti7ipz-KXzNGQPpTkoxbmEd7DHiEhsnjdcsBFycTdvj_iGr_EhR4nh29vzjgaQPxWTKLrH1mrIv0dA74-KlBWJErq2DvmbpY1u9IJnClRMrbehQj7mGqPkclMau0mZBKMu_BIzWHcbzIpJuFqPzv3Jj2qsMkjFWWZ_iRC88yxfAvfDIr0dZ8sLxTrlQnv4AErKoQG1o_iuQHOnLgdIxCy98zbWTIo3zb5V_Oou_3kb3YN1UMFA5UyL70V6-LsHJie2kN7XHB3POFd9CIwg",
    "expires_at": 1800206426128,
    "created_at": 1797614426129,
    "updated_at": 1797614426129
  },
  "auditSeq": 8
}

{
  "tool": "clerk.invitation.revoke",
  "provider": "clerk",
  "operation": "invitation.revoke",
  "operationClass": "write",
  "dryRun": false,
  "requestId": "req_8dddcf698bbe4beb9b18",
  "durationMs": 162,
  "ok": true,
  "summary": "Revoked invitation inv_3NejSVvckShLcku0LadW9wAf0CK",
  "data": {
    "object": "invitation",
    "id": "inv_3NejSVvckShLcku0LadW9wAf0CK",
    "email_address": "ahmadbinibrohim+stromexmcpproof@gmail.com",
    "public_metadata": {},
    "revoked": true,
    "status": "revoked",
    "expires_at": 1800206426128,
    "created_at": 1797614426129,
    "updated_at": 1797614426636
  },
  "auditSeq": 9
}
```

## call openai.validate.independent
```
{"ts":"2026-12-18T17:20:27.012Z","level":"info","msg":"server assembled","providers":["openai"],"tools":30,"protectedOperations":"approval","readOnly":false,"spending":true}
{"ts":"2026-12-18T17:20:28.215Z","level":"error","msg":"tool failed","tool":"openai.validate.independent","code":"PROVIDER_NOT_FOUND","resource":"openai.validate.independent"}
{
  "tool": "openai.validate.independent",
  "provider": "openai",
  "operation": "validate.independent",
  "operationClass": "write",
  "dryRun": false,
  "requestId": "req_8e1223674b204a94b289",
  "durationMs": 1201,
  "ok": false,
  "summary": "openai.validate.independent failed: openai validate.independent failed with HTTP 404: invalid_request_error: model_not_found: The model `gpt-5` has been deprecated, learn more here: https://platform.openai.com/docs/deprecations",
  "error": {
    "code": "PROVIDER_NOT_FOUND",
    "message": "openai validate.independent failed with HTTP 404: invalid_request_error: model_not_found: The model `gpt-5` has been deprecated, learn more here: https://platform.openai.com/docs/deprecations",
    "remediation": "The resource does not exist under this account. Verify the identifier, and that the credential is scoped to the right account or organisation.",
    "retryable": false,
    "httpStatus": 404,
    "details": {
      "error": {
        "code": "model_not_found",
        "message": "The model `gpt-5` has been deprecated, learn more here: https://platform.openai.com/docs/deprecations",
        "param": null,
        "type": "invalid_request_error"
      }
    }
  },
  "auditSeq": 10
}
```
