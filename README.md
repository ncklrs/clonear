<p align="center">
  <img src="public/logo.svg" alt="Clonear Logo" width="80" height="80" />
</p>

<h1 align="center">Clonear</h1>

<p align="center">
  <strong>A feature-rich project management tool inspired by Linear</strong>
</p>

<p align="center">
  <a href="#features">Features</a> •
  <a href="#tech-stack">Tech Stack</a> •
  <a href="#getting-started">Getting Started</a> •
  <a href="#environment-variables">Environment</a> •
  <a href="#development">Development</a>
</p>

---

## Features

### Core Issue Management
- **Issue Tracking** - Create, edit, and manage issues with rich metadata
- **Kanban Board** - Drag-and-drop board view with status columns
- **List View** - Traditional list view with sorting and filtering
- **Issue Relations** - Link issues as blocking, blocked by, relates to, or duplicate
- **Sub-issues** - Create parent-child issue hierarchies
- **Comments** - Threaded comments with nested replies

### Project Planning
- **Projects** - Organize work into projects with milestones and progress tracking
- **Cycles** - Time-boxed sprints with burndown tracking
- **Initiatives** - Group projects under strategic initiatives
- **Project Documents** - Rich text documents with auto-save (Google Docs-style)
- **Timeline View** - Gantt-style project timeline visualization

### Team Collaboration
- **Teams** - Multi-team support with team-specific workflows
- **Team Members** - Invite and manage team members with roles (owner, admin, member)
- **Asks** - External request intake from Slack, email, or forms
- **Activity Feed** - Real-time activity tracking on issues

### Analytics & Insights
- **Metrics Dashboard** - Issue count, effort, cycle time, lead time, triage time
- **Time-Series Charts** - Track trends over time with area and line charts
- **Distribution Charts** - Analyze by status, priority, assignee, project
- **Custom Dashboards** - Build personalized dashboards with widgets
- **CSV Export** - Export filtered data for external analysis

### Integrations
- **GitHub Integration** - Link PRs and commits to issues
- **Auto-progression** - Automatically update issue status based on PR activity
- **OAuth Authentication** - Secure sign-in with GitHub

### User Experience
- **Dark/Light Theme** - System-aware theme with manual override
- **Keyboard Shortcuts** - Full keyboard navigation (↑↓ navigate, Enter select, Esc close)
- **Compact Mode** - Dense view for power users
- **Responsive Design** - Works on desktop and mobile
- **Real-time Updates** - Optimistic UI with instant feedback

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Framework** | [Next.js 16](https://nextjs.org/) with App Router |
| **Language** | [TypeScript](https://www.typescriptlang.org/) |
| **Styling** | [Tailwind CSS](https://tailwindcss.com/) |
| **Database** | [SQLite](https://www.sqlite.org/) via [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) |
| **Authentication** | [NextAuth.js](https://next-auth.js.org/) with GitHub OAuth |
| **State Management** | [Zustand](https://zustand-demo.pmnd.rs/) |
| **Charts** | [Recharts](https://recharts.org/) |
| **Icons** | [Lucide React](https://lucide.dev/) |
| **Runtime** | [Bun](https://bun.sh/) |

---

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/) >= 1.0 (or Node.js >= 18)
- [Git](https://git-scm.com/)
- GitHub OAuth App (for authentication)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/ncklrs/clonear.git
   cd clonear
   ```

2. **Install dependencies**
   ```bash
   bun install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```
   Edit `.env.local` with your configuration (see [Environment Variables](#environment-variables))

4. **Run the development server**
   ```bash
   bun dev
   ```

5. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

### Quick Start (No Auth)

For quick local development without GitHub OAuth:

```bash
# Install and run
bun install
bun dev
```

The app will work with a demo user and local SQLite database.

---

## Environment Variables

Create a `.env.local` file in the root directory:

```env
# Authentication (required for GitHub OAuth)
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-key-here-generate-with-openssl

# GitHub OAuth (optional - for authentication)
GITHUB_ID=your-github-oauth-app-id
GITHUB_SECRET=your-github-oauth-app-secret

# GitHub Integration (optional - for PR/commit linking)
GITHUB_APP_ID=your-github-app-id
GITHUB_PRIVATE_KEY=your-github-app-private-key
GITHUB_WEBHOOK_SECRET=your-webhook-secret

# Database (optional - defaults to ~/.linear-clone/data.db)
DATABASE_PATH=./data.db
```

### Generating Secrets

```bash
# Generate NEXTAUTH_SECRET
openssl rand -base64 32
```

### Setting up GitHub OAuth

1. Go to [GitHub Developer Settings](https://github.com/settings/developers)
2. Click "New OAuth App"
3. Fill in the details:
   - **Application name:** Clonear Local
   - **Homepage URL:** http://localhost:3000
   - **Authorization callback URL:** http://localhost:3000/api/auth/callback/github
4. Copy the Client ID and Client Secret to your `.env.local`

---

## Development

### Available Scripts

```bash
# Development server with hot reload
bun dev

# Type checking
bun run type:check

# Production build
bun run build

# Start production server
bun start

# Lint code
bun run lint

# Reset database (delete and recreate)
rm -f ~/.linear-clone/data.db && bun dev
```

### Project Structure

```
clonear/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── api/                # API routes
│   │   │   ├── issues/         # Issue CRUD
│   │   │   ├── projects/       # Projects & documents
│   │   │   ├── cycles/         # Sprint cycles
│   │   │   ├── insights/       # Analytics APIs
│   │   │   ├── dashboards/     # Custom dashboards
│   │   │   ├── asks/           # External requests
│   │   │   ├── github/         # GitHub integration
│   │   │   └── ...
│   │   ├── login/              # Login page
│   │   └── page.tsx            # Main app page
│   ├── components/             # React components
│   │   ├── issues/             # Issue list, detail, kanban
│   │   ├── projects/           # Projects view
│   │   ├── cycles/             # Cycles view
│   │   ├── insights/           # Analytics dashboard
│   │   ├── asks/               # Asks management
│   │   ├── settings/           # Settings panels
│   │   ├── layout/             # Sidebar, header
│   │   └── modals/             # Modal dialogs
│   ├── hooks/                  # Custom React hooks
│   ├── lib/                    # Utilities
│   │   ├── db/                 # Database setup & queries
│   │   └── utils.ts            # Helper functions
│   ├── store/                  # Zustand state management
│   └── types/                  # TypeScript definitions
├── public/                     # Static assets
├── .env.example                # Environment template
└── package.json
```

### Database

Clonear uses SQLite for simplicity and zero-config setup. The database is automatically created on first run.

**Tables:**
- `users` - User accounts
- `teams` - Team workspaces
- `team_members` - Team membership
- `issues` - Issue tracking
- `issue_relations` - Issue links
- `issue_status_history` - Status change tracking
- `comments` - Issue comments
- `projects` - Project management
- `project_documents` - Rich text documents
- `milestones` - Project milestones
- `cycles` - Sprint cycles
- `initiatives` - Strategic initiatives
- `labels` - Issue labels
- `asks` - External requests
- `ask_channels` - Request intake channels
- `dashboards` - Custom dashboards
- `dashboard_widgets` - Dashboard widgets
- `github_repos` - Connected repositories
- `github_pull_requests` - Linked PRs
- `github_commits` - Linked commits

### API Routes

| Endpoint | Methods | Description |
|----------|---------|-------------|
| `/api/issues` | GET, POST | List and create issues |
| `/api/issues/[id]` | GET, PATCH, DELETE | Issue CRUD |
| `/api/issues/[id]/relations` | GET, POST, DELETE | Issue relations |
| `/api/projects` | GET, POST | List and create projects |
| `/api/projects/[id]/documents` | GET, POST | Project documents |
| `/api/cycles` | GET, POST | List and create cycles |
| `/api/insights/metrics` | GET | Aggregate metrics |
| `/api/insights/time-series` | GET | Time-based chart data |
| `/api/insights/distribution` | GET | Grouped chart data |
| `/api/insights/export` | GET | CSV export |
| `/api/dashboards` | GET, POST | Custom dashboards |
| `/api/asks` | GET, POST | External requests |
| `/api/github/repos` | GET, POST | GitHub repositories |

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `↑` / `↓` | Navigate issues |
| `Enter` | Select issue |
| `Esc` | Close panel/modal |
| `c` | Create new issue |
| `⌘K` / `Ctrl+K` | Open search |

---

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## Acknowledgments

- Inspired by [Linear](https://linear.app) - the tool that makes issue tracking enjoyable
- Built with [Next.js](https://nextjs.org/) and the amazing React ecosystem

---

<p align="center">
  Made with ❤️ by <a href="https://github.com/ncklrs">ncklrs</a>
</p>
