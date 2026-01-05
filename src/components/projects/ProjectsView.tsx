'use client';

import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { format, differenceInDays, isPast } from 'date-fns';
import {
  ChevronDown,
  ChevronRight,
  Calendar,
  Target,
  Plus,
  MoreHorizontal,
  Folder,
  CheckCircle2,
  Circle,
  AlertCircle,
  Flag,
  Users,
  TrendingUp,
  FileText,
} from 'lucide-react';
import { ProjectDocumentEditor } from './ProjectDocumentEditor';
import { CreateProjectModal } from './CreateProjectModal';

// Types for the Projects view
interface Project {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  color: string;
  lead_id?: string;
  status: 'planned' | 'in_progress' | 'completed' | 'cancelled' | 'paused';
  start_date?: string;
  target_date?: string;
  health?: 'on_track' | 'at_risk' | 'off_track';
  progress?: number;
  initiative_id?: string;
  milestone_count?: number;
  issue_count?: number;
  completed_issue_count?: number;
  document_count?: number;
}

interface ProjectDocument {
  id: string;
  projectId: string;
  title: string;
  content: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
  creator?: {
    id: string;
    name: string;
    email: string;
  } | null;
}

interface Initiative {
  id: string;
  name: string;
  description?: string;
  color?: string;
  status: 'active' | 'completed' | 'cancelled';
  owner_id?: string;
  project_count?: number;
}

interface Milestone {
  id: string;
  project_id: string;
  name: string;
  description?: string;
  target_date?: string;
  completed_at?: string;
  sort_order: number;
}

const PROJECT_STATUS_CONFIG = {
  planned: { label: 'Planned', color: '#6B7280', icon: Circle },
  in_progress: { label: 'In Progress', color: '#3B82F6', icon: TrendingUp },
  completed: { label: 'Completed', color: '#10B981', icon: CheckCircle2 },
  cancelled: { label: 'Cancelled', color: '#EF4444', icon: AlertCircle },
  paused: { label: 'Paused', color: '#F59E0B', icon: AlertCircle },
};

const PROJECT_HEALTH_CONFIG = {
  on_track: { label: 'On Track', color: '#10B981', bg: 'bg-green-500/20' },
  at_risk: { label: 'At Risk', color: '#F59E0B', bg: 'bg-yellow-500/20' },
  off_track: { label: 'Off Track', color: '#EF4444', bg: 'bg-red-500/20' },
};

export function ProjectsView() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [initiatives, setInitiatives] = useState<Initiative[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode] = useState<'list' | 'board' | 'timeline'>('list');
  const [groupBy, setGroupBy] = useState<'none' | 'initiative' | 'status'>('initiative');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [projectsRes, initiativesRes, milestonesRes] = await Promise.all([
        fetch('/api/projects'),
        fetch('/api/initiatives'),
        fetch('/api/milestones'),
      ]);

      const [projectsData, initiativesData, milestonesData] = await Promise.all([
        projectsRes.json(),
        initiativesRes.ok ? initiativesRes.json() : [],
        milestonesRes.ok ? milestonesRes.json() : [],
      ]);

      setProjects(projectsData);
      setInitiatives(initiativesData);
      setMilestones(milestonesData);
    } catch (error) {
      console.error('Failed to fetch projects data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleProject = (projectId: string) => {
    setExpandedProjects(prev => {
      const next = new Set(prev);
      if (next.has(projectId)) {
        next.delete(projectId);
      } else {
        next.add(projectId);
      }
      return next;
    });
  };

  const getProjectMilestones = (projectId: string) => {
    return milestones.filter(m => m.project_id === projectId);
  };

  const getProjectsByInitiative = (initiativeId: string | null) => {
    if (initiativeId === null) {
      return projects.filter(p => !p.initiative_id);
    }
    return projects.filter(p => p.initiative_id === initiativeId);
  };

  const getProjectsByStatus = (status: string) => {
    return projects.filter(p => p.status === status);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--accent)]" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[var(--background)]">
      {/* Header */}
      <header className="flex items-center justify-between h-12 px-4 border-b border-[var(--border)]">
        <div className="flex items-center gap-3">
          <h1 className="text-sm font-medium">Projects</h1>
          <span className="text-xs text-[var(--muted)] bg-[var(--card)] px-1.5 py-0.5 rounded">
            {projects.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* View Mode Toggle */}
          <div className="flex items-center bg-[var(--card)] rounded p-0.5">
            {(['list', 'board', 'timeline'] as const).map(mode => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={cn(
                  'px-2 py-1 text-xs rounded transition-colors capitalize',
                  viewMode === mode
                    ? 'bg-[var(--accent)] text-white'
                    : 'text-[var(--muted)] hover:text-[var(--foreground)]'
                )}
              >
                {mode}
              </button>
            ))}
          </div>

          {/* Group By */}
          <select
            value={groupBy}
            onChange={e => setGroupBy(e.target.value as typeof groupBy)}
            className="text-xs bg-[var(--card)] border border-[var(--border)] rounded px-2 py-1"
          >
            <option value="none">No grouping</option>
            <option value="initiative">By Initiative</option>
            <option value="status">By Status</option>
          </select>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-1 px-2 py-1 text-xs bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] rounded transition-colors"
          >
            <Plus className="w-3 h-3" />
            New Project
          </button>
        </div>
      </header>

      {/* Create Project Modal */}
      <CreateProjectModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={fetchData}
      />

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {viewMode === 'timeline' ? (
          <TimelineView projects={projects} />
        ) : groupBy === 'initiative' ? (
          <InitiativeGroupedView
            initiatives={initiatives}
            projects={projects}
            milestones={milestones}
            expandedProjects={expandedProjects}
            onToggleProject={toggleProject}
          />
        ) : groupBy === 'status' ? (
          <StatusGroupedView
            projects={projects}
            milestones={milestones}
            expandedProjects={expandedProjects}
            onToggleProject={toggleProject}
          />
        ) : (
          <div className="p-4 space-y-2">
            {projects.map(project => (
              <ProjectCard
                key={project.id}
                project={project}
                milestones={getProjectMilestones(project.id)}
                isExpanded={expandedProjects.has(project.id)}
                onToggle={() => toggleProject(project.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface InitiativeGroupedViewProps {
  initiatives: Initiative[];
  projects: Project[];
  milestones: Milestone[];
  expandedProjects: Set<string>;
  onToggleProject: (id: string) => void;
}

function InitiativeGroupedView({
  initiatives,
  projects,
  milestones,
  expandedProjects,
  onToggleProject,
}: InitiativeGroupedViewProps) {
  const unassignedProjects = projects.filter(p => !p.initiative_id);

  return (
    <div className="p-4 space-y-6">
      {initiatives.map(initiative => {
        const initiativeProjects = projects.filter(p => p.initiative_id === initiative.id);
        if (initiativeProjects.length === 0) return null;

        return (
          <InitiativeSection
            key={initiative.id}
            initiative={initiative}
            projects={initiativeProjects}
            milestones={milestones}
            expandedProjects={expandedProjects}
            onToggleProject={onToggleProject}
          />
        );
      })}

      {unassignedProjects.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-[var(--muted)] mb-3">
            No Initiative ({unassignedProjects.length})
          </h3>
          <div className="space-y-2">
            {unassignedProjects.map(project => (
              <ProjectCard
                key={project.id}
                project={project}
                milestones={milestones.filter(m => m.project_id === project.id)}
                isExpanded={expandedProjects.has(project.id)}
                onToggle={() => onToggleProject(project.id)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface InitiativeSectionProps {
  initiative: Initiative;
  projects: Project[];
  milestones: Milestone[];
  expandedProjects: Set<string>;
  onToggleProject: (id: string) => void;
}

function InitiativeSection({
  initiative,
  projects,
  milestones,
  expandedProjects,
  onToggleProject,
}: InitiativeSectionProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const completedProjects = projects.filter(p => p.status === 'completed').length;
  const progress = projects.length > 0 ? (completedProjects / projects.length) * 100 : 0;

  return (
    <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] overflow-hidden">
      {/* Initiative Header */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="flex items-center gap-3 w-full px-4 py-3 hover:bg-[var(--card-hover)] transition-colors text-left"
      >
        {isCollapsed ? (
          <ChevronRight className="w-4 h-4 text-[var(--muted)]" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[var(--muted)]" />
        )}

        <div
          className="w-3 h-3 rounded-full"
          style={{ backgroundColor: initiative.color || '#6B7280' }}
        />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium">{initiative.name}</span>
            <span className={cn(
              'text-[10px] px-1.5 py-0.5 rounded',
              initiative.status === 'active' ? 'bg-green-500/20 text-green-500' :
              initiative.status === 'completed' ? 'bg-[var(--muted)]/20 text-[var(--muted)]' :
              'bg-red-500/20 text-red-500'
            )}>
              {initiative.status}
            </span>
            <span className="text-xs text-[var(--muted)]">
              {projects.length} projects
            </span>
          </div>
          {initiative.description && (
            <p className="text-xs text-[var(--muted)] truncate mt-0.5">
              {initiative.description}
            </p>
          )}
        </div>

        {/* Progress */}
        <div className="flex items-center gap-2">
          <div className="w-20 h-1.5 bg-[var(--background)] rounded-full overflow-hidden">
            <div
              className="h-full bg-[var(--accent)] rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-xs text-[var(--muted)] w-8 text-right">
            {Math.round(progress)}%
          </span>
        </div>
      </button>

      {/* Projects */}
      {!isCollapsed && (
        <div className="px-4 pb-4 space-y-2">
          {projects.map(project => (
            <ProjectCard
              key={project.id}
              project={project}
              milestones={milestones.filter(m => m.project_id === project.id)}
              isExpanded={expandedProjects.has(project.id)}
              onToggle={() => onToggleProject(project.id)}
              compact
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface StatusGroupedViewProps {
  projects: Project[];
  milestones: Milestone[];
  expandedProjects: Set<string>;
  onToggleProject: (id: string) => void;
}

function StatusGroupedView({
  projects,
  milestones,
  expandedProjects,
  onToggleProject,
}: StatusGroupedViewProps) {
  const statuses: Array<keyof typeof PROJECT_STATUS_CONFIG> = [
    'in_progress',
    'planned',
    'paused',
    'completed',
    'cancelled',
  ];

  return (
    <div className="p-4 space-y-6">
      {statuses.map(status => {
        const statusProjects = projects.filter(p => p.status === status);
        if (statusProjects.length === 0) return null;

        const config = PROJECT_STATUS_CONFIG[status];
        const StatusIcon = config.icon;

        return (
          <div key={status}>
            <div className="flex items-center gap-2 mb-3">
              <StatusIcon className="w-4 h-4" style={{ color: config.color }} />
              <h3 className="text-sm font-medium">{config.label}</h3>
              <span className="text-xs text-[var(--muted)]">
                ({statusProjects.length})
              </span>
            </div>
            <div className="space-y-2">
              {statusProjects.map(project => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  milestones={milestones.filter(m => m.project_id === project.id)}
                  isExpanded={expandedProjects.has(project.id)}
                  onToggle={() => onToggleProject(project.id)}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface ProjectCardProps {
  project: Project;
  milestones: Milestone[];
  isExpanded: boolean;
  onToggle: () => void;
  compact?: boolean;
}

function ProjectCard({ project, milestones, isExpanded, onToggle, compact }: ProjectCardProps) {
  const [documents, setDocuments] = useState<ProjectDocument[]>([]);
  const [documentsLoaded, setDocumentsLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<'milestones' | 'documents'>('milestones');
  const [isCreatingDoc, setIsCreatingDoc] = useState(false);
  const [editingDocument, setEditingDocument] = useState<ProjectDocument | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);

  const statusConfig = PROJECT_STATUS_CONFIG[project.status];
  const StatusIcon = statusConfig.icon;
  const healthConfig = project.health ? PROJECT_HEALTH_CONFIG[project.health] : null;

  const progress = project.progress ??
    (project.completed_issue_count && project.issue_count
      ? (project.completed_issue_count / project.issue_count) * 100
      : 0);

  const daysUntilTarget = project.target_date
    ? differenceInDays(new Date(project.target_date), new Date())
    : null;

  const isOverdue = project.target_date && isPast(new Date(project.target_date)) && project.status !== 'completed';

  // Fetch documents when expanded
  useEffect(() => {
    if (isExpanded && !documentsLoaded) {
      fetchDocuments();
    }
  }, [isExpanded, documentsLoaded]);

  const fetchDocuments = async () => {
    try {
      const response = await fetch(`/api/projects/${project.id}/documents`);
      if (response.ok) {
        const data = await response.json();
        setDocuments(data);
        setDocumentsLoaded(true);
      }
    } catch (error) {
      console.error('Failed to fetch documents:', error);
    }
  };

  const handleCreateDocument = async () => {
    setIsCreatingDoc(true);
    try {
      const response = await fetch(`/api/projects/${project.id}/documents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Untitled', content: '' }),
      });

      if (response.ok) {
        const newDoc = await response.json();
        setDocuments(prev => [newDoc, ...prev]);
        setEditingDocument(newDoc);
        setIsEditorOpen(true);
      }
    } catch (error) {
      console.error('Failed to create document:', error);
    } finally {
      setIsCreatingDoc(false);
    }
  };

  const handleSaveDocument = (savedDoc: ProjectDocument) => {
    setDocuments(prev =>
      prev.map(doc => (doc.id === savedDoc.id ? savedDoc : doc))
    );
  };

  const handleDeleteDocument = (docId: string) => {
    setDocuments(prev => prev.filter(doc => doc.id !== docId));
  };

  const hasExpandableContent = milestones.length > 0 || documents.length > 0 || isExpanded;

  return (
    <div className={cn(
      'bg-[var(--background)] rounded-lg border border-[var(--border)] overflow-hidden',
      compact && 'bg-[var(--card-hover)]'
    )}>
      {/* Project Header */}
      <button
        onClick={onToggle}
        className="flex items-center gap-3 w-full px-4 py-3 hover:bg-[var(--card-hover)] transition-colors text-left"
      >
        {hasExpandableContent ? (
          isExpanded ? (
            <ChevronDown className="w-4 h-4 text-[var(--muted)]" />
          ) : (
            <ChevronRight className="w-4 h-4 text-[var(--muted)]" />
          )
        ) : (
          <div className="w-4 h-4" />
        )}

        {/* Project Icon */}
        <div
          className="w-6 h-6 rounded flex items-center justify-center text-xs"
          style={{ backgroundColor: project.color + '20', color: project.color }}
        >
          {project.icon || <Folder className="w-3 h-3" />}
        </div>

        {/* Project Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium truncate">{project.name}</span>
            <StatusIcon className="w-3.5 h-3.5" style={{ color: statusConfig.color }} />
            {healthConfig && (
              <span className={cn(
                'text-[10px] px-1.5 py-0.5 rounded',
                healthConfig.bg
              )} style={{ color: healthConfig.color }}>
                {healthConfig.label}
              </span>
            )}
            {/* Documents count badge */}
            {(project.document_count ?? documents.length) > 0 && (
              <span className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-[var(--accent)]/10 text-[var(--accent)]">
                <FileText className="w-2.5 h-2.5" />
                {project.document_count ?? documents.length}
              </span>
            )}
          </div>

          {project.description && !compact && (
            <p className="text-xs text-[var(--muted)] truncate mt-0.5">
              {project.description}
            </p>
          )}

          {/* Meta info */}
          <div className="flex items-center gap-3 mt-1 text-xs text-[var(--muted)]">
            {project.target_date && (
              <span className={cn(
                'flex items-center gap-1',
                isOverdue && 'text-red-500'
              )}>
                <Calendar className="w-3 h-3" />
                {format(new Date(project.target_date), 'MMM d')}
                {daysUntilTarget !== null && daysUntilTarget > 0 && (
                  <span>({daysUntilTarget}d)</span>
                )}
              </span>
            )}
            {milestones.length > 0 && (
              <span className="flex items-center gap-1">
                <Flag className="w-3 h-3" />
                {milestones.filter(m => m.completed_at).length}/{milestones.length} milestones
              </span>
            )}
            {project.issue_count !== undefined && (
              <span className="flex items-center gap-1">
                {project.completed_issue_count ?? 0}/{project.issue_count} issues
              </span>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="flex items-center gap-2">
          <div className="w-20 h-1.5 bg-[var(--card)] rounded-full overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-all',
                isOverdue ? 'bg-red-500' : 'bg-[var(--accent)]'
              )}
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-xs text-[var(--muted)] w-8 text-right">
            {Math.round(progress)}%
          </span>
        </div>
      </button>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="border-t border-[var(--border)]">
          {/* Tabs */}
          <div className="flex items-center gap-4 px-4 py-2 border-b border-[var(--border)]">
            <button
              onClick={() => setActiveTab('milestones')}
              className={cn(
                'text-xs font-medium pb-1 border-b-2 transition-colors',
                activeTab === 'milestones'
                  ? 'border-[var(--accent)] text-[var(--foreground)]'
                  : 'border-transparent text-[var(--muted)] hover:text-[var(--foreground)]'
              )}
            >
              Milestones ({milestones.length})
            </button>
            <button
              onClick={() => setActiveTab('documents')}
              className={cn(
                'text-xs font-medium pb-1 border-b-2 transition-colors',
                activeTab === 'documents'
                  ? 'border-[var(--accent)] text-[var(--foreground)]'
                  : 'border-transparent text-[var(--muted)] hover:text-[var(--foreground)]'
              )}
            >
              Documents ({documents.length})
            </button>
          </div>

          {/* Tab Content */}
          <div className="px-4 pb-3 pt-2">
            {activeTab === 'milestones' ? (
              milestones.length > 0 ? (
                <div className="space-y-2">
                  {milestones
                    .sort((a, b) => a.sort_order - b.sort_order)
                    .map(milestone => (
                      <MilestoneRow key={milestone.id} milestone={milestone} />
                    ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--muted)] text-center py-4">
                  No milestones yet.
                </p>
              )
            ) : (
              <div className="space-y-2">
                {/* New Document Button */}
                <button
                  onClick={handleCreateDocument}
                  disabled={isCreatingDoc}
                  className="flex items-center gap-2 w-full px-3 py-2 text-xs text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-hover)] rounded border border-dashed border-[var(--border)] transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  {isCreatingDoc ? 'Creating...' : 'New Document'}
                </button>

                {/* Documents List */}
                {documents.length > 0 ? (
                  documents.map(doc => (
                    <button
                      key={doc.id}
                      onClick={() => {
                        setEditingDocument(doc);
                        setIsEditorOpen(true);
                      }}
                      className="flex items-center gap-3 w-full px-3 py-2 text-left rounded hover:bg-[var(--card-hover)] transition-colors"
                    >
                      <FileText className="w-4 h-4 text-[var(--muted)] flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <span className="text-sm truncate block">{doc.title}</span>
                        <span className="text-xs text-[var(--muted)]">
                          Updated {new Date(doc.updatedAt).toLocaleDateString()}
                        </span>
                      </div>
                    </button>
                  ))
                ) : (
                  <p className="text-xs text-[var(--muted)] text-center py-4">
                    No documents yet. Create one to start.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Document Editor Modal */}
      <ProjectDocumentEditor
        projectId={project.id}
        document={editingDocument}
        isOpen={isEditorOpen}
        onClose={() => {
          setIsEditorOpen(false);
          setEditingDocument(null);
        }}
        onSave={handleSaveDocument}
        onDelete={handleDeleteDocument}
      />
    </div>
  );
}

interface MilestoneRowProps {
  milestone: Milestone;
}

function MilestoneRow({ milestone }: MilestoneRowProps) {
  const isCompleted = !!milestone.completed_at;
  const isOverdue = milestone.target_date &&
    isPast(new Date(milestone.target_date)) &&
    !isCompleted;

  return (
    <div className="flex items-center gap-3 px-2 py-1.5 rounded hover:bg-[var(--card-hover)]">
      {isCompleted ? (
        <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
      ) : (
        <Circle className={cn(
          'w-4 h-4 flex-shrink-0',
          isOverdue ? 'text-red-500' : 'text-[var(--muted)]'
        )} />
      )}

      <span className={cn(
        'flex-1 text-sm',
        isCompleted && 'line-through text-[var(--muted)]'
      )}>
        {milestone.name}
      </span>

      {milestone.target_date && (
        <span className={cn(
          'text-xs',
          isOverdue ? 'text-red-500' : 'text-[var(--muted)]'
        )}>
          {format(new Date(milestone.target_date), 'MMM d')}
        </span>
      )}
    </div>
  );
}

interface TimelineViewProps {
  projects: Project[];
}

function TimelineView({ projects }: TimelineViewProps) {
  // Filter projects that have dates
  const projectsWithDates = projects.filter(p => p.start_date || p.target_date);

  if (projectsWithDates.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-[var(--muted)]">
        <Calendar className="w-12 h-12 mb-4 opacity-50" />
        <p className="text-sm">No projects with dates</p>
        <p className="text-xs mt-1">Add start and target dates to see timeline</p>
      </div>
    );
  }

  // Calculate timeline bounds
  const dates = projectsWithDates.flatMap(p => [
    p.start_date ? new Date(p.start_date) : null,
    p.target_date ? new Date(p.target_date) : null,
  ]).filter(Boolean) as Date[];

  const minDate = new Date(Math.min(...dates.map(d => d.getTime())));
  const maxDate = new Date(Math.max(...dates.map(d => d.getTime())));
  const totalDays = differenceInDays(maxDate, minDate) || 1;

  return (
    <div className="p-4">
      {/* Timeline Header */}
      <div className="flex items-center justify-between mb-4 px-4">
        <span className="text-xs text-[var(--muted)]">
          {format(minDate, 'MMM d, yyyy')}
        </span>
        <span className="text-xs text-[var(--muted)]">
          {format(maxDate, 'MMM d, yyyy')}
        </span>
      </div>

      {/* Timeline */}
      <div className="space-y-3">
        {projectsWithDates.map(project => {
          const startDate = project.start_date ? new Date(project.start_date) : new Date();
          const endDate = project.target_date ? new Date(project.target_date) : startDate;

          const startOffset = differenceInDays(startDate, minDate);
          const duration = differenceInDays(endDate, startDate) || 1;

          const leftPercent = (startOffset / totalDays) * 100;
          const widthPercent = (duration / totalDays) * 100;

          const statusConfig = PROJECT_STATUS_CONFIG[project.status];

          return (
            <div key={project.id} className="relative h-10 bg-[var(--card)] rounded">
              <div
                className="absolute top-1 bottom-1 rounded flex items-center px-2 min-w-[100px]"
                style={{
                  left: `${leftPercent}%`,
                  width: `${Math.max(widthPercent, 10)}%`,
                  backgroundColor: project.color + '40',
                  borderLeft: `3px solid ${project.color}`,
                }}
              >
                <span className="text-xs font-medium truncate">{project.name}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
