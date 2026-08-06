import DashboardCards from '@/components/ui/DashboardCards';
import { BarChart, PieChart, LineChart } from '@/components/ui/charts';
import RecentActivity from '@/components/ui/RecentActivity';

interface DashboardStats {
  totalUsers: number;
  activeUsers: number;
  bannedUsers: number;
  openTickets: number;
  inProgressTickets: number;
  closedTickets: number;
}

interface DashboardCharts {
  ticketsByStatus: Array<{ label: string; count: number }>;
  ticketsByCategory: Array<{ label: string; count: number }>;
  ticketsByDivision: Array<{ label: string; count: number }>;
  monthlyTrend: Array<{ month: string; count: number }>;
}

interface DashboardRecent {
  latestTickets: Array<{ id: string; title: string; status: string; created_at: string }>;
  latestUsers: Array<{ id: string; full_name: string; email: string; created_at: string }>;
  latestAuditLogs: Array<{ id: string; action: string; target_user_id: string; created_at: string }>;
}

async function getData() {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? '';
    const [statsRes, chartsRes, recentRes] = await Promise.all([
      fetch(`${baseUrl}/api/admin/dashboard/stats`, { cache: 'no-store' }),
      fetch(`${baseUrl}/api/admin/dashboard/charts`, { cache: 'no-store' }),
      fetch(`${baseUrl}/api/admin/dashboard/recent`, { cache: 'no-store' })
    ]);

    const [statsData, chartsData, recentData] = await Promise.all([
      statsRes.json(),
      chartsRes.json(),
      recentRes.json()
    ]);

    return {
      stats: statsData.error ? { totalUsers: 0, activeUsers: 0, bannedUsers: 0, openTickets: 0, inProgressTickets: 0, closedTickets: 0 } : statsData.data,
      charts: chartsData.error ? { ticketsByStatus: [], ticketsByCategory: [], ticketsByDivision: [], monthlyTrend: [] } : chartsData.data,
      recent: recentData.error ? { latestTickets: [], latestUsers: [], latestAuditLogs: [] } : recentData.data
    };
  } catch {
    return {
      stats: { totalUsers: 0, activeUsers: 0, bannedUsers: 0, openTickets: 0, inProgressTickets: 0, closedTickets: 0 },
      charts: { ticketsByStatus: [], ticketsByCategory: [], ticketsByDivision: [], monthlyTrend: [] },
      recent: { latestTickets: [], latestUsers: [], latestAuditLogs: [] },
      error: true
    };
  }
}

async function DashboardPage() {
  const data = await getData();

  if (data.error) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <p className="text-red-600 font-medium">Failed to load dashboard data</p>
          <p className="text-red-500 text-sm mt-2">Please try refreshing the page</p>
        </div>
      </div>
    );
  }

  const cards = [
    { title: 'Total Users', value: data.stats.totalUsers, description: 'All registered users', className: 'bg-gradient-to-br from-blue-500 to-blue-600 text-white' },
    { title: 'Active Users', value: data.stats.activeUsers, description: 'Users with active status', className: 'bg-gradient-to-br from-green-500 to-green-600 text-white' },
    { title: 'Banned Users', value: data.stats.bannedUsers, description: 'Users currently banned', className: 'bg-gradient-to-br from-red-500 to-red-600 text-white' },
    { title: 'Open Tickets', value: data.stats.openTickets, description: 'New tickets pending review', className: 'bg-gradient-to-br from-orange-500 to-orange-600 text-white' },
    { title: 'In Progress', value: data.stats.inProgressTickets, description: 'Tickets being worked on', className: 'bg-gradient-to-br from-purple-500 to-purple-600 text-white' },
    { title: 'Closed Tickets', value: data.stats.closedTickets, description: 'Resolved tickets', className: 'bg-gradient-to-br from-gray-600 to-gray-700 text-white' }
  ];

  return (
    <div className="p-4 md:p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-600 mt-2">Overview of your platform statistics and recent activity</p>
      </div>

      <div className="mb-8">
        <DashboardCards cards={cards} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <PieChart data={data.charts.ticketsByStatus} title="Tickets by Status" />
        <BarChart data={data.charts.ticketsByCategory} title="Tickets by Category" />
        <BarChart data={data.charts.ticketsByDivision} title="Tickets by Division" />
        <LineChart data={data.charts.monthlyTrend} title="Monthly Ticket Trend" />
      </div>

      <RecentActivity />
    </div>
  );
}

export default DashboardPage;