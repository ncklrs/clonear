'use client';

import { useState, useEffect, useMemo } from 'react';
import { useStore } from '@/store';
import { cn } from '@/lib/utils';
import {
  STATUS_CONFIG,
  PRIORITY_CONFIG,
  IssueStatus,
  IssuePriority,
  InsightMetrics,
  DistributionDataPoint,
  TimeSeriesDataPoint,
} from '@/types';
import {
  BarChart3,
  Download,
  ChevronDown,
  ChevronUp,
  Filter,
  CheckCircle2,
  Clock,
  TrendingUp,
  FileText,
  Loader2,
  X,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  LineChart,
  Line,
  ResponsiveContainer,
} from 'recharts';

// Date range options
const DATE_RANGES = [
  { label: 'Last 7 days', value: '7d', days: 7 },
  { label: 'Last 14 days', value: '14d', days: 14 },
  { label: 'Last 30 days', value: '30d', days: 30 },
  { label: 'Last 90 days', value: '90d', days: 90 },
  { label: 'All time', value: 'all', days: null },
];

// Colors for charts
const CHART_COLORS = {
  primary: '#5e6ad2',
  secondary: '#22c55e',
  tertiary: '#f59e0b',
  muted: '#6b7280',
};

export function InsightsView() {
  const { teams, projects, users } = useStore();

  // State
  const [dateRange, setDateRange] = useState('30d');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Filter state
  const [selectedTeam, setSelectedTeam] = useState<string>('');
  const [selectedProject, setSelectedProject] = useState<string>('');
  const [selectedAssignee, setSelectedAssignee] = useState<string>('');
  const [selectedStatuses, setSelectedStatuses] = useState<IssueStatus[]>([]);
  const [selectedPriorities, setSelectedPriorities] = useState<IssuePriority[]>([]);

  // Data state
  const [metrics, setMetrics] = useState<InsightMetrics | null>(null);
  const [statusDistribution, setStatusDistribution] = useState<DistributionDataPoint[]>([]);
  const [priorityDistribution, setPriorityDistribution] = useState<DistributionDataPoint[]>([]);
  const [issueTrend, setIssueTrend] = useState<{ date: string; created: number; completed: number }[]>([]);
  const [cycleTimeTrend, setCycleTimeTrend] = useState<TimeSeriesDataPoint[]>([]);

  // Loading states
  const [isMetricsLoading, setIsMetricsLoading] = useState(true);
  const [isChartsLoading, setIsChartsLoading] = useState(true);

  // Build query params for API calls
  const buildQueryParams = useMemo(() => {
    const params = new URLSearchParams();

    // Date range
    const range = DATE_RANGES.find((r) => r.value === dateRange);
    if (range?.days) {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - range.days);
      params.set('startDate', startDate.toISOString().split('T')[0]);
    }

    // Filters
    if (selectedTeam) params.set('teamId', selectedTeam);
    if (selectedProject) params.set('projectId', selectedProject);
    if (selectedAssignee) params.set('assigneeId', selectedAssignee);
    if (selectedStatuses.length > 0) params.set('status', selectedStatuses.join(','));
    if (selectedPriorities.length > 0) params.set('priority', selectedPriorities.join(','));

    return params.toString();
  }, [dateRange, selectedTeam, selectedProject, selectedAssignee, selectedStatuses, selectedPriorities]);

  // Fetch metrics
  useEffect(() => {
    const fetchMetrics = async () => {
      setIsMetricsLoading(true);
      try {
        const response = await fetch(`/api/insights/metrics?${buildQueryParams}`);
        if (response.ok) {
          const data = await response.json();
          setMetrics(data);
        }
      } catch (error) {
        console.error('Failed to fetch metrics:', error);
      } finally {
        setIsMetricsLoading(false);
      }
    };

    fetchMetrics();
  }, [buildQueryParams]);

  // Fetch chart data
  useEffect(() => {
    const fetchChartData = async () => {
      setIsChartsLoading(true);
      try {
        const [statusRes, priorityRes, trendRes, cycleTimeRes] = await Promise.all([
          fetch(`/api/insights/distribution?groupBy=status&${buildQueryParams}`),
          fetch(`/api/insights/distribution?groupBy=priority&${buildQueryParams}`),
          fetch(`/api/insights/time-series?metric=issue_count&interval=day&${buildQueryParams}`),
          fetch(`/api/insights/time-series?metric=completed&interval=week&${buildQueryParams}`),
        ]);

        if (statusRes.ok) {
          const data = await statusRes.json();
          // Add colors from STATUS_CONFIG
          const withColors = data.map((item: DistributionDataPoint) => ({
            ...item,
            color: STATUS_CONFIG[item.name as IssueStatus]?.color || '#6b7280',
          }));
          setStatusDistribution(withColors);
        }

        if (priorityRes.ok) {
          const data = await priorityRes.json();
          // Add colors from PRIORITY_CONFIG
          const withColors = data.map((item: DistributionDataPoint) => ({
            ...item,
            color: PRIORITY_CONFIG[item.name as IssuePriority]?.color || '#6b7280',
          }));
          setPriorityDistribution(withColors);
        }

        if (trendRes.ok) {
          const data = await trendRes.json();
          // Transform to include both created and completed
          const transformed = data.map((item: TimeSeriesDataPoint & { created?: number; completed?: number }) => ({
            date: item.date,
            created: item.created ?? item.value ?? 0,
            completed: item.completed ?? 0,
          }));
          setIssueTrend(transformed);
        }

        if (cycleTimeRes.ok) {
          const data = await cycleTimeRes.json();
          setCycleTimeTrend(data);
        }
      } catch (error) {
        console.error('Failed to fetch chart data:', error);
      } finally {
        setIsChartsLoading(false);
      }
    };

    fetchChartData();
  }, [buildQueryParams]);

  // Handle export
  const handleExport = async () => {
    setIsExporting(true);
    try {
      const response = await fetch(`/api/insights/export?${buildQueryParams}`);
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `insights-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (error) {
      console.error('Failed to export:', error);
    } finally {
      setIsExporting(false);
    }
  };

  // Toggle status filter
  const toggleStatus = (status: IssueStatus) => {
    setSelectedStatuses((prev) =>
      prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status]
    );
  };

  // Toggle priority filter
  const togglePriority = (priority: IssuePriority) => {
    setSelectedPriorities((prev) =>
      prev.includes(priority) ? prev.filter((p) => p !== priority) : [...prev, priority]
    );
  };

  // Clear all filters
  const clearFilters = () => {
    setSelectedTeam('');
    setSelectedProject('');
    setSelectedAssignee('');
    setSelectedStatuses([]);
    setSelectedPriorities([]);
  };

  const hasActiveFilters =
    selectedTeam || selectedProject || selectedAssignee || selectedStatuses.length > 0 || selectedPriorities.length > 0;

  return (
    <div className="flex flex-col h-full bg-[var(--background)]">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-4 py-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-[var(--accent)]" />
          <h1 className="text-lg font-semibold">Insights</h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Date Range Picker */}
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="text-sm bg-[var(--card)] border border-[var(--border)] rounded px-3 py-1.5 focus:outline-none focus:border-[var(--accent)]"
          >
            {DATE_RANGES.map((range) => (
              <option key={range.value} value={range.value}>
                {range.label}
              </option>
            ))}
          </select>

          {/* Export Button */}
          <button
            onClick={handleExport}
            disabled={isExporting}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-[var(--card)] border border-[var(--border)] rounded hover:bg-[var(--card-hover)] transition-colors disabled:opacity-50"
          >
            {isExporting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            Export
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Metric Cards */}
        <section>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              icon={FileText}
              label="Total Issues"
              value={metrics?.issueCount ?? 0}
              isLoading={isMetricsLoading}
            />
            <MetricCard
              icon={CheckCircle2}
              label="Completed"
              value={metrics?.completedCount ?? 0}
              subtitle={
                metrics && metrics.issueCount > 0
                  ? `${Math.round((metrics.completedCount / metrics.issueCount) * 100)}%`
                  : undefined
              }
              isLoading={isMetricsLoading}
            />
            <MetricCard
              icon={Clock}
              label="Avg Cycle Time"
              value={metrics?.avgCycleTime != null ? `${metrics.avgCycleTime.toFixed(1)}d` : '-'}
              isLoading={isMetricsLoading}
            />
            <MetricCard
              icon={TrendingUp}
              label="Avg Lead Time"
              value={metrics?.avgLeadTime != null ? `${metrics.avgLeadTime.toFixed(1)}d` : '-'}
              isLoading={isMetricsLoading}
            />
          </div>
        </section>

        {/* Filter Section */}
        <section>
          <button
            onClick={() => setIsFilterOpen(!isFilterOpen)}
            className="flex items-center gap-2 text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
          >
            <Filter className="w-4 h-4" />
            Filters
            {hasActiveFilters && (
              <span className="px-1.5 py-0.5 text-[10px] bg-[var(--accent)] text-white rounded-full">
                Active
              </span>
            )}
            {isFilterOpen ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          {isFilterOpen && (
            <div className="mt-3 p-4 bg-[var(--card)] border border-[var(--border)] rounded-lg">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
                {/* Team Dropdown */}
                <div>
                  <label className="block text-xs text-[var(--muted)] mb-1.5">Team</label>
                  <select
                    value={selectedTeam}
                    onChange={(e) => setSelectedTeam(e.target.value)}
                    className="w-full text-sm bg-[var(--background)] border border-[var(--border)] rounded px-2 py-1.5"
                  >
                    <option value="">All Teams</option>
                    {teams.map((team) => (
                      <option key={team.id} value={team.id}>
                        {team.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Project Dropdown */}
                <div>
                  <label className="block text-xs text-[var(--muted)] mb-1.5">Project</label>
                  <select
                    value={selectedProject}
                    onChange={(e) => setSelectedProject(e.target.value)}
                    className="w-full text-sm bg-[var(--background)] border border-[var(--border)] rounded px-2 py-1.5"
                  >
                    <option value="">All Projects</option>
                    {projects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Assignee Dropdown */}
                <div>
                  <label className="block text-xs text-[var(--muted)] mb-1.5">Assignee</label>
                  <select
                    value={selectedAssignee}
                    onChange={(e) => setSelectedAssignee(e.target.value)}
                    className="w-full text-sm bg-[var(--background)] border border-[var(--border)] rounded px-2 py-1.5"
                  >
                    <option value="">All Assignees</option>
                    {users.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Status Multi-select */}
                <div>
                  <label className="block text-xs text-[var(--muted)] mb-1.5">Status</label>
                  <div className="flex flex-wrap gap-1">
                    {(Object.keys(STATUS_CONFIG) as IssueStatus[]).map((status) => (
                      <button
                        key={status}
                        onClick={() => toggleStatus(status)}
                        className={cn(
                          'px-2 py-0.5 text-[10px] rounded border transition-colors',
                          selectedStatuses.includes(status)
                            ? 'border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]'
                            : 'border-[var(--border)] text-[var(--muted)] hover:border-[var(--muted)]'
                        )}
                      >
                        {STATUS_CONFIG[status].label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Priority Multi-select */}
                <div>
                  <label className="block text-xs text-[var(--muted)] mb-1.5">Priority</label>
                  <div className="flex flex-wrap gap-1">
                    {(Object.keys(PRIORITY_CONFIG) as IssuePriority[]).map((priority) => (
                      <button
                        key={priority}
                        onClick={() => togglePriority(priority)}
                        className={cn(
                          'px-2 py-0.5 text-[10px] rounded border transition-colors',
                          selectedPriorities.includes(priority)
                            ? 'border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]'
                            : 'border-[var(--border)] text-[var(--muted)] hover:border-[var(--muted)]'
                        )}
                      >
                        {PRIORITY_CONFIG[priority].label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Clear Filters */}
              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="mt-3 flex items-center gap-1 text-xs text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
                >
                  <X className="w-3 h-3" />
                  Clear all filters
                </button>
              )}
            </div>
          )}
        </section>

        {/* Charts Section */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Issues by Status - Bar Chart */}
          <ChartCard title="Issues by Status" isLoading={isChartsLoading}>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={statusDistribution} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: 'var(--muted)' }}
                  tickFormatter={(value) => STATUS_CONFIG[value as IssueStatus]?.label || value}
                  axisLine={{ stroke: 'var(--border)' }}
                  tickLine={{ stroke: 'var(--border)' }}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: 'var(--muted)' }}
                  axisLine={{ stroke: 'var(--border)' }}
                  tickLine={{ stroke: 'var(--border)' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--card)',
                    border: '1px solid var(--border)',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                  labelFormatter={(value) => STATUS_CONFIG[value as IssueStatus]?.label || value}
                />
                <Bar dataKey="value" name="Issues" radius={[4, 4, 0, 0]}>
                  {statusDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color || CHART_COLORS.primary} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Issues by Priority - Pie Chart */}
          <ChartCard title="Issues by Priority" isLoading={isChartsLoading}>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={priorityDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="value"
                  nameKey="name"
                  label={({ name, percent }) =>
                    `${PRIORITY_CONFIG[name as IssuePriority]?.label || name}: ${((percent ?? 0) * 100).toFixed(0)}%`
                  }
                  labelLine={{ stroke: 'var(--muted)', strokeWidth: 1 }}
                >
                  {priorityDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color || CHART_COLORS.primary} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--card)',
                    border: '1px solid var(--border)',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                  formatter={(value, name) => [
                    value ?? 0,
                    PRIORITY_CONFIG[name as IssuePriority]?.label || name,
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Issue Trend - Area Chart */}
          <ChartCard title="Issue Trend" isLoading={isChartsLoading}>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={issueTrend} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={CHART_COLORS.primary} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={CHART_COLORS.primary} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={CHART_COLORS.secondary} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={CHART_COLORS.secondary} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: 'var(--muted)' }}
                  axisLine={{ stroke: 'var(--border)' }}
                  tickLine={{ stroke: 'var(--border)' }}
                  tickFormatter={(value) => {
                    const date = new Date(value);
                    return `${date.getMonth() + 1}/${date.getDate()}`;
                  }}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: 'var(--muted)' }}
                  axisLine={{ stroke: 'var(--border)' }}
                  tickLine={{ stroke: 'var(--border)' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--card)',
                    border: '1px solid var(--border)',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                  labelFormatter={(value) => new Date(value).toLocaleDateString()}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="created"
                  name="Created"
                  stroke={CHART_COLORS.primary}
                  fill="url(#colorCreated)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke={CHART_COLORS.secondary}
                  fill="url(#colorCompleted)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Cycle Time Trend - Line Chart */}
          <ChartCard title="Cycle Time Trend" isLoading={isChartsLoading}>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={cycleTimeTrend} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: 'var(--muted)' }}
                  axisLine={{ stroke: 'var(--border)' }}
                  tickLine={{ stroke: 'var(--border)' }}
                  tickFormatter={(value) => {
                    const date = new Date(value);
                    return `${date.getMonth() + 1}/${date.getDate()}`;
                  }}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: 'var(--muted)' }}
                  axisLine={{ stroke: 'var(--border)' }}
                  tickLine={{ stroke: 'var(--border)' }}
                  tickFormatter={(value) => `${value}d`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--card)',
                    border: '1px solid var(--border)',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                  labelFormatter={(value) => new Date(value).toLocaleDateString()}
                  formatter={(value) => [`${Number(value ?? 0).toFixed(1)} days`, 'Avg Cycle Time']}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  name="Cycle Time"
                  stroke={CHART_COLORS.tertiary}
                  strokeWidth={2}
                  dot={{ fill: CHART_COLORS.tertiary, strokeWidth: 0, r: 3 }}
                  activeDot={{ r: 5, stroke: CHART_COLORS.tertiary, strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </section>
      </div>
    </div>
  );
}

// Metric Card Component
interface MetricCardProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  subtitle?: string;
  isLoading?: boolean;
}

function MetricCard({ icon: Icon, label, value, subtitle, isLoading }: MetricCardProps) {
  return (
    <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4">
      {isLoading ? (
        <div className="animate-pulse">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 bg-[var(--border)] rounded" />
            <div className="h-4 w-20 bg-[var(--border)] rounded" />
          </div>
          <div className="h-8 w-24 bg-[var(--border)] rounded" />
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2 mb-2">
            <div className="p-1.5 bg-[var(--accent)]/10 rounded">
              <Icon className="w-4 h-4 text-[var(--accent)]" />
            </div>
            <span className="text-xs text-[var(--muted)]">{label}</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold">{value}</span>
            {subtitle && <span className="text-sm text-[var(--muted)]">{subtitle}</span>}
          </div>
        </>
      )}
    </div>
  );
}

// Chart Card Component
interface ChartCardProps {
  title: string;
  isLoading?: boolean;
  children: React.ReactNode;
}

function ChartCard({ title, isLoading, children }: ChartCardProps) {
  return (
    <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4">
      <h3 className="text-sm font-medium mb-4">{title}</h3>
      {isLoading ? (
        <div className="h-[280px] flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[var(--muted)]" />
        </div>
      ) : (
        children
      )}
    </div>
  );
}
