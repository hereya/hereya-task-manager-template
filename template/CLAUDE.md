# hereya-task-manager

MCP (Model Context Protocol) server deployed as an AWS Lambda behind API Gateway HTTP API v2 with OAuth2 authentication via hereya.

## Deployment

To deploy to the staging workspace:

```bash
npm run deploy -- -w {{deployWorkspace}}
```

This builds the project (UI + server) and runs `hereya deploy` targeting the `{{deployWorkspace}}` workspace.

To deploy to the default (dev) workspace:

```bash
npm run deploy
```

## Quick commands

```bash
npm run dev          # Local dev server with OAuth (uses hereya run for env vars)
npm run build        # Bundle handler with esbuild
npm run deploy       # Build + deploy (predeploy runs build automatically)
npm run deploy -- -w {{deployWorkspace}}  # Deploy to staging workspace
npm run typecheck    # TypeScript type checking (no emit)
npm run inspect      # Launch MCP Inspector against local dev server
```

## Architecture

### Dual-mode operation

- **Production**: Lambda handler (`src/handler.ts`) behind API Gateway with Lambda authorizer
- **Development**: Local HTTP server (`src/dev-server.ts`) simulating API Gateway behavior

### Request flow (production)

```
Client → API Gateway → Lambda Authorizer (JWT/RS256) → Lambda Handler → MCP SDK → Tool
                            ↓ (reject)
                     401 Unauthorized
```

The handler is **auth-agnostic** — it never checks authentication. The Lambda authorizer handles all auth; only authenticated requests reach the handler. The handler extracts `userId`, `orgId`, `orgRole` from the authorizer context and passes them as `authInfo` to MCP tools.

### Request flow (local dev)

```
Client → dev-server (JWT validation) → fake API Gateway event → handler → MCP SDK → Tool
              ↓ (reject)
         401 Unauthorized
```

The dev server validates JWTs directly (RS256 + JWKS), constructs a fake `APIGatewayProxyEventV2`, and invokes the real handler — same code path as production.

## Source files

```
src/
├── handler.ts       # Lambda entry point — creates MCP server + transport, extracts authInfo
├── server.ts        # MCP server factory — creates McpServer, registers tools
├── secrets.ts       # Resolves SECRET_KEYS env vars from AWS Secrets Manager
├── dev-server.ts    # Local HTTP server with JWT validation + PRM endpoint
├── app/
│   └── task-ui.ts   # Task Manager MCP App UI (built into dist/task-app.html via Vite)
├── lib/
│   ├── db.ts        # DynamoDB operations (CRUD for tasks)
│   ├── s3.ts        # S3 presigned URL generation for file attachments
│   ├── types.ts     # Shared types (Task, TaskFile)
│   └── ulid.ts      # ULID generator
└── tools/
    ├── index.ts     # Tool registration hub
    └── tasks.ts     # Task tools (list, get, create, update, delete, upload/download URLs) + MCP App resource
```

## Adding a new tool

1. Create `src/tools/my-tool.ts`:
```typescript
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

export function registerMyTool(server: McpServer) {
  server.registerTool(
    "my-tool",
    {
      title: "My Tool",
      description: "What this tool does",
      inputSchema: {
        param: z.string().describe("Parameter description"),
      },
    },
    async ({ param }, { authInfo }) => {
      const userId = (authInfo?.extra as Record<string, unknown>)?.userId ?? "anonymous";
      return {
        content: [{ type: "text", text: `Result: ${param}` }],
      };
    }
  );
}
```

2. Register in `src/tools/index.ts`:
```typescript
import { registerMyTool } from "./my-tool.js";
// ... in registerTools():
registerMyTool(server);
```

## Auth context in tools

Tools receive auth info via the second parameter's `authInfo.extra`:
```typescript
async ({ input }, { authInfo }) => {
  const extra = authInfo?.extra as Record<string, unknown>;
  const userId = extra?.userId;   // User's ID
  const orgId = extra?.orgId;     // Organization ID
  const orgRole = extra?.orgRole; // Role in org (e.g., "OWNER")
}
```

## Build

esbuild bundles `src/handler.ts` into a single CommonJS file at `dist/handler.js` targeting Node 22. All dependencies (including AWS SDK) are bundled — no Lambda layers needed.

## Infrastructure

Uses [hereya](https://hereya.dev) with the `aws/mcp-lambda` infrastructure package. Config in `hereya.yaml`.

**Infrastructure (aws/mcp-lambda) manages:**
- Lambda function (handler) + Lambda authorizer (JWT/RS256)
- API Gateway HTTP API v2 with routes: `POST /mcp` (auth required), `GET /.well-known/oauth-protected-resource` (public)
- Custom domain via Route53 + ACM
- Secrets Manager integration

**Deployment config:**
- `hereyaconfig/hereyavars/aws--mcp-lambda.yaml` — staging-specific settings (domain, OAuth URL, org ID)

## Environment variables

| Variable | Description | Where set |
|---|---|---|
| `OAUTH_SERVER_URL` | OAuth server base URL | hereya env / hereyaconfig |
| `BOUND_ORG_ID` | Organization ID for access control | hereya env / hereyaconfig |
| `PORT` | Dev server port (default: 3000) | hereyaconfig |
| `SECRET_KEYS` | Comma-separated env var names to resolve from Secrets Manager | hereya env |

## Local development

Requires hereya-cloud running locally (default: http://localhost:5173) for OAuth.

```bash
# Start dev server (injects env vars via hereya run)
npm run dev

# Or manually with env vars
OAUTH_SERVER_URL=http://localhost:5173 BOUND_ORG_ID=<org-id> node --import tsx src/dev-server.ts
```

The dev server exposes:
- `POST /mcp` — MCP endpoint (requires valid JWT)
- `GET /.well-known/oauth-protected-resource` — Protected Resource Metadata (RFC 9728)

## Key technical details

- MCP transport: `WebStandardStreamableHTTPServerTransport` with `enableJsonResponse: true` (no SSE)
- Lambda creates a new MCP server + transport per request (stateless)
- API Gateway HTTP API v2 cannot customize the 401 response from the authorizer (no custom headers/body). MCP clients discover OAuth via well-known URLs as fallback.
