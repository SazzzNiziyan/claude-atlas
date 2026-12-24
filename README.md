<p align="center">
  <img width="100%" alt="Claude Atlas — Discover, Learn, Build, Automate" src="https://capsule-render.vercel.app/api?type=venom&amp;height=210&amp;color=0:34242c,45:ad583e,100:ed9974&amp;text=Claude%20Atlas&amp;fontColor=ffffff&amp;fontSize=50&amp;desc=Discover%20%E2%80%A2%20Learn%20%E2%80%A2%20Build%20%E2%80%A2%20Automate&amp;descSize=17&amp;descAlignY=73&amp;animation=fadeIn" />
</p>
<p align="center">
  <img alt="Discover verified tools, learn, build and automate" src="https://readme-typing-svg.demolab.com?font=Fira+Code&amp;size=18&amp;pause=1100&amp;color=E58B6B&amp;center=true&amp;vCenter=true&amp;width=520&amp;lines=Explore+the+AI+ecosystem;Discover+MCP+servers+and+tools;Learn+with+grounded+resources;Build+with+GenAI" />
</p>
<p align="center">
  <a href="https://claude-atlas-web-5pdq.onrender.com/"><strong>Explore Claude Atlas</strong></a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#local-development">Local development</a> ·
  <a href="#documentation">Documentation</a>
</p>
<p align="center">
  <img alt="Next.js TypeScript Python PostgreSQL Redis Docker" src="https://skillicons.dev/icons?i=nextjs,ts,python,fastapi,postgres,redis,docker,githubactions" />
</p>

# Claude Atlas

An **independent educational ecosystem** for discovering AI tools, MCP servers, developer resources and learning material. Claude Atlas combines a searchable resource directory with learning, community and GenAI discovery workflows. It is not an official Anthropic product.

## Explore the layers

```text
                         ┌──────────────────────────────┐
                        /     DISCOVER · LEARN · BUILD /|
                       /______________________________/ |
                       |    EXPLORER / NEXT.JS UI     | /
                       |______________________________|/
                    ┌───────────────────────────────────┐
                   /     APPLICATION & WEB PROXY        /|
                  /___________________________________/ |
                  | Auth · Catalog · Community · BFF | /
                  |___________________________________|/
               ┌──────────────────────────────────────────┐
              /    GENAI · MCP · A2A SERVICE LAYER        /|
             /__________________________________________/ |
             |  Retrieval · Orchestration · Discovery   | /
             |__________________________________________|/
          ┌─────────────────────────────────────────────────┐
         /         DATA & EDITORIAL FOUNDATION              /|
        /_________________________________________________/ |
        | PostgreSQL / Neon · Redis · Sanity CMS          | /
        |_________________________________________________|/
```

| Experience | What it connects |
| :--- | :--- |
| **Discover** | Sourced tool and MCP catalog, provenance and discovery paths |
| **Learn** | Documentation, tutorials and YouTube learning resources |
| **Build** | Developer resources, workflows and community marketplace |
| **GenAI** | Retrieval-grounded discovery and recommendations, with metadata/transcript provenance |

## Architecture

The monorepo separates the web application from the Python services. The web proxy mediates assistant access rather than exposing internal GenAI endpoints directly.

```mermaid
flowchart TB
    U["Browser / learner"] --> W["Next.js web · Auth.js · UI / BFF"]
    W --> G["FastAPI GenAI · LangGraph / RAG"]
    W --> P[("Neon PostgreSQL")]
    W --> S["Sanity CMS"]
    W --> R[("Redis")]
    G --> P
    G --> E["External source connectors"]
    G --> L["Model and embedding providers"]
    subgraph Services["Independent service modules"]
      M["MCP"]
      A["A2A"]
    end
    classDef web fill:#b45d40,color:#fff,stroke:#e58b6b
    classDef service fill:#3d3348,color:#fff,stroke:#ae8cc6
    classDef data fill:#243e47,color:#fff,stroke:#74b8c5
    class W web
    class G,M,A service
    class P,R,S data
```

**Engineering decisions**

- Next.js App Router and TypeScript for the web/UI and BFF; Python FastAPI for GenAI orchestration.
- PostgreSQL as relational source of truth; Sanity for editorial content.
- Auth.js authentication, role/permission re-validation, and internal service authentication.
- Source discovery tracks coverage and provenance. Metadata-only video records are clearly distinguished from transcript-grounded content.
- Isolated service CI, schema checks, and automated web test commands. See the workflow and documented limitations for verification details.
- MCP and A2A are separate service modules in the repository; the documented Render topology deploys web and GenAI rather than presenting every service as publicly deployed.

## Repository map

| Path | Responsibility |
| :--- | :--- |
| [apps/web](apps/web) | Next.js interface, API routes, authentication and database integration |
| [apps/sanity](apps/sanity) | Editorial content studio |
| [services/genai](services/genai) | Retrieval, source discovery, model orchestration |
| [services/mcp](services/mcp) | MCP service module |
| [services/a2a](services/a2a) | A2A service module |
| [infra](infra) | Infrastructure and database support |
| [docs](docs) | Architecture, database, deployment and source sync |
| [.github/workflows/ci.yml](.github/workflows/ci.yml) | CI workflow |

## Local development

Use the repository's pnpm workspace and environment templates. Configure a **development** database and service credentials according to the docs before running services.

```bash
git clone https://github.com/SazzzNiziyan/claude-atlas.git
cd claude-atlas
pnpm install
pnpm dev:web
```

The web workspace depends on configured companion services for its full functionality. Use [deployment](docs/DEPLOYMENT.md) and [database](docs/DATABASE.md) documentation for environment configuration and service startup; never commit actual credentials.

**Existing project commands**

```bash
pnpm lint:web
pnpm typecheck:web
pnpm test:web
pnpm build:web
pnpm test:e2e
```

The end-to-end suite requires its configured test environment. Test commands and their presence are not a claim that every test currently passes.

## Documentation

<details open>
<summary><strong>Architecture and engineering</strong></summary>

- [Architecture overview](docs/ARCHITECTURE.md)
- [Architecture decisions](ARCHITECTURE_DECISIONS.md)
- [Database](docs/DATABASE.md)
- [Technical concepts](TECHNICAL_CONCEPTS.md)

</details>
<details>
<summary><strong>Operations and known limitations</strong></summary>

- [Catalog sync and provenance](docs/CATALOG_SYNC.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Render deployment](docs/DEPLOYMENT_RENDER.md)
- [GenAI readiness](docs/GENAI_READINESS_AND_DEPLOYMENT.md)
- [Known limitations](KNOWN_LIMITATIONS.md)

</details>

<p align="center">
  <img width="100%" alt="Claude Atlas" src="https://capsule-render.vercel.app/api?type=waving&amp;height=90&amp;section=footer&amp;color=0:34242c,100:ad583e" />
</p>
