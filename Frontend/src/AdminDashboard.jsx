import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import AdminLayout from "./components/AdminLayout";
import api from "./utils/api";

const fallbackChart = [
  { label: "Jan", value: 4 },
  { label: "Feb", value: 7 },
  { label: "Mar", value: 9 },
  { label: "Apr", value: 14 },
  { label: "May", value: 11 },
  { label: "Jun", value: 16 },
];

const normalize = (payload) => payload?.data?.data ?? payload?.data ?? payload ?? {};

const formatDateLabel = (label) => {
  if (!label) return "";

  const parsed = new Date(label);
  if (!Number.isNaN(parsed.getTime())) {
    // If it's just YYYY-MM
    if (/^\d{4}-\d{2}$/.test(label)) {
      return parsed.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
    }
    // If it's a full date YYYY-MM-DD
    return parsed.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  return String(label);
};

function GrowthTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="admin-chart-tooltip">
      <div className="admin-chart-tooltip-label">{label}</div>
      <div className="admin-chart-tooltip-value">{payload[0].value} users</div>
    </div>
  );
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState({ total_users: 0, active_users: 0, inactive_users: 0 });
  const [chart, setChart] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    let pollTimer = null;

    const run = async () => {
      try {
        const [summaryRes, usersRes] = await Promise.all([
          api.get(`/admin/dashboard/summary?t=${Date.now()}`),
          api.get(`/admin/users?t=${Date.now()}`),
        ]);

        if (!mounted) return;

        const summaryData = normalize(summaryRes);
        const usersList = normalize(usersRes);
        const usersArray = Array.isArray(usersList) ? usersList : (usersList?.data || []);

        setSummary({
          total_users: summaryData.total_users ?? usersArray.length ?? 0,
          active_users: summaryData.active_users ?? 0,
          inactive_users: summaryData.inactive_users ?? 0,
        });

        // Group users by month for the current year
        const currentYear = new Date().getFullYear();
        const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const monthlyCounts = months.reduce((acc, m) => ({ ...acc, [m]: 0 }), {});

        usersArray.forEach((u) => {
          const dateStr = u.created_at || u.createdAt || u.date_joined || u.timestamp || u.date;
          if (dateStr) {
            const d = new Date(dateStr);
            if (d.getFullYear() === currentYear) {
              const mName = months[d.getMonth()];
              monthlyCounts[mName] += 1;
            }
          }
        });

        const formattedChart = months.map((m) => ({
          name: m,
          value: monthlyCounts[m],
        }));

        setChart(formattedChart);
      } catch (err) {
        if (!mounted) return;
        console.error("Dashboard Load Error:", err);
      } finally {
        if (mounted) {
          setLoading(false);
          pollTimer = setTimeout(run, 5000);
        }
      }
    };

    run();
    return () => {
      mounted = false;
      if (pollTimer) clearTimeout(pollTimer);
    };
  }, []);

  return (
    <AdminLayout>
      <div className="admin-grid">
        <div className="admin-cards">
          <div className="admin-card admin-stat">
            <div className="admin-card-label">Total Users</div>
            <div className="admin-card-value">{loading ? "..." : summary.total_users}</div>
            <div className="admin-card-subtext">All registered TrialDesk users</div>
          </div>
          <div className="admin-card admin-stat">
            <div className="admin-card-label">Active Users</div>
            <div className="admin-card-value">{loading ? "..." : summary.active_users}</div>
            <div className="admin-card-subtext">Users marked active</div>
          </div>
          <div className="admin-card admin-stat">
            <div className="admin-card-label">Inactive Users</div>
            <div className="admin-card-value">{loading ? "..." : summary.inactive_users}</div>
            <div className="admin-card-subtext">Users marked inactive</div>
          </div>
        </div>

        <div className="admin-panel">
          <div className="admin-panel-head">
            <div>
              <div className="admin-panel-title">User Growth</div>
              <div className="admin-panel-subtitle">Monthly new registrations over the year</div>
            </div>
            <button className="admin-btn admin-btn-secondary" type="button" onClick={() => navigate("/admin/users")}>
              View Users
            </button>
          </div>

          <div className="admin-chart-wrapper" style={{ background: "var(--admin-surface-2)", border: "1px solid var(--admin-border)", borderRadius: "22px", padding: "24px" }}>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={chart} margin={{ top: 10, right: 12, left: 0, bottom: 8 }}>
                <defs>
                  <linearGradient id="adminGrowthStroke" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="var(--admin-primary)" />
                    <stop offset="100%" stopColor="#8f8bff" />
                  </linearGradient>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--admin-primary)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="var(--admin-primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" stroke="var(--admin-border)" vertical={false} />
                <XAxis
                  dataKey="name"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "var(--admin-muted)", fontSize: 12 }}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "var(--admin-muted)", fontSize: 12 }}
                  width={30}
                />
                <Tooltip 
                  content={<GrowthTooltip />} 
                  cursor={{ stroke: "var(--admin-border)", strokeWidth: 1 }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="url(#adminGrowthStroke)"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorValue)"
                  dot={{ r: 4, fill: "var(--admin-primary)", stroke: "var(--admin-surface)", strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: "var(--admin-primary)", stroke: "var(--admin-surface)", strokeWidth: 2 }}
                  isAnimationActive={true}
                  animationDuration={1000}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
