# hereya/task-manager-template

Hereya template that scaffolds a **Task Manager MCP server** into an AWS CodeCommit repository. The seeded project is a fully functional MCP (Model Context Protocol) server deployed as an AWS Lambda behind API Gateway HTTP API v2 with OAuth2 authentication, backed by DynamoDB for storage and S3 for file attachments.

No CI/CD pipeline is created — only the CodeCommit repository with Git credentials. Deployment is done manually via `hereya deploy`.

## What it creates

### AWS Resources

| Resource | Description |
|----------|-------------|
| **CodeCommit Repository** | Git repository seeded with the task manager source code |
| **IAM User** | Dedicated user for Git HTTPS access (`<name>-git-user`) |
| **IAM Git Credentials** | HTTPS credentials for pushing/pulling to CodeCommit |
| **Secrets Manager Secret** | Stores the Git password (`<name>/git-password`) |

### Seeded Project

The CodeCommit repo is initialized with a complete MCP server project including:

- Lambda handler + local dev server (dual-mode: production Lambda / local HTTP)
- MCP tools: list tasks, get task, create task/event, update task, delete task, file upload/download URLs
- MCP App UI (interactive task manager built with Vite)
- MCP prompts: list-tasks, create-task, create-event, task-summary
- DynamoDB data layer (CRUD operations)
- S3 presigned URL generation for file attachments
- JWT/RS256 validation for local development
- Hereya deployment configuration (`hereya.yaml` + `hereyaconfig/`)

The seeded project uses these hereya infrastructure packages:
- `aws/mcp-lambda` — Lambda + API Gateway + OAuth authorizer + custom domain
- `aws/dynamodb` — DynamoDB table (partition key: `userId`, sort key: `taskId`)
- `aws/s3bucket` — S3 bucket for file attachments

## Parameters

### Common (provided by Hereya automatically)

| Parameter | Description |
|-----------|-------------|
| `projectName` | Project identifier (e.g. `myorg/task-app`). Used to name AWS resources (slashes replaced with hyphens). |
| `workspace` | Current Hereya workspace name. Injected into the seeded `hereya.yaml`. |
| `deployWorkspace` | Target workspace for staging/production deployment. Injected into `CLAUDE.md` deployment instructions. |

### Template-specific

| Parameter | Description |
|-----------|-------------|
| `organizationId` | Hereya Cloud organization ID. Injected into `hereyaconfig/hereyavars/aws--mcp-lambda.yaml` as the `organizationId` field. Used by the Lambda authorizer to restrict access to a specific organization. |
| `customDomain` | Custom domain for the API Gateway endpoint (e.g. `task.example.com`). Injected into `hereyaconfig/hereyavars/aws--mcp-lambda.yaml` as the `customDomain` field. The `aws/mcp-lambda` package configures Route53 + ACM for this domain. |

### How parameters are injected

During CDK synthesis, the local bundler:

1. Copies the `template/` directory into the S3 asset bundle
2. Appends `project` and `workspace` to `hereya.yaml`
3. Writes `hereyaconfig/hereyavars/aws--mcp-lambda.yaml` with `organizationId`, `customDomain`, and `oauthServerUrl`
4. Replaces `{{deployWorkspace}}` placeholders in `CLAUDE.md`

## Outputs

| Output | Description |
|--------|-------------|
| `hereyaGitRemoteUrl` | CodeCommit HTTPS clone URL (`https://git-codecommit.<region>.amazonaws.com/v1/repos/<name>`) |
| `hereyaGitUsername` | Git HTTPS username for cloning and pushing |
| `hereyaGitPassword` | Secrets Manager ARN containing the Git password (auto-resolved by Hereya) |

## Usage

### Initialize a project from this template

```bash
hereya init --template hereya/task-manager-template \
  --parameters organizationId=<org-id>,customDomain=<domain>,deployWorkspace=<workspace>
```

### Clone and work on the seeded repo

After initialization, use the Git credentials from the outputs to clone:

```bash
git clone <hereyaGitRemoteUrl>
cd <project-name>
npm install
```

### Deploy the seeded project

```bash
npm run deploy                    # Deploy to default workspace
npm run deploy -- -w <workspace>  # Deploy to a specific workspace
```

### Local development

```bash
npm run dev      # Start local dev server with OAuth (requires hereya-cloud running)
npm run inspect  # Launch MCP Inspector against local dev server
```
