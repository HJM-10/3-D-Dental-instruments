import { useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Clock3,
  DollarSign,
  Eye,
  ExternalLink,
  PackageSearch,
  PieChart,
  ShoppingBag,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';

const money = (value) => `$${Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
const number = (value) => Number(value || 0).toLocaleString();
const seconds = (value) => {
  const total = Number(value || 0);
  if (total < 60) return `${Math.round(total)}s`;
  const minutes = Math.floor(total / 60);
  const remaining = Math.round(total % 60);
  return `${minutes}m ${remaining}s`;
};

const formatDate = (value) => {
  if (!value) return 'N/A';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

const handleKeyboardOpen = (event, onClick) => {
  if (!onClick) return;
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    onClick();
  }
};

const KpiCard = ({ icon: Icon, label, value, detail, tone, onClick }) => (
  <button className="analytics-kpi-card analytics-clickable" onClick={onClick} type="button">
    <div className={`analytics-kpi-icon ${tone}`}>
      <Icon size={24} />
    </div>
    <div>
      <p>{label}</p>
      <strong>{value}</strong>
      {detail && <span>{detail}</span>}
    </div>
  </button>
);

const EmptyBlock = ({ label }) => (
  <div className="analytics-empty">
    <PackageSearch size={30} />
    <span>{label}</span>
  </div>
);

const SalesLineChart = ({ data, onClick }) => {
  const points = data || [];
  const maxRevenue = Math.max(...points.map((item) => Number(item.revenue || 0)), 1);
  const width = 640;
  const height = 220;
  const padding = 24;
  const xStep = points.length > 1 ? (width - padding * 2) / (points.length - 1) : 0;
  const path = points
    .map((item, index) => {
      const x = padding + index * xStep;
      const y = height - padding - (Number(item.revenue || 0) / maxRevenue) * (height - padding * 2);
      return `${index === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(' ');

  return (
    <div
      className="analytics-chart-panel analytics-wide-panel analytics-clickable"
      onClick={onClick}
      onKeyDown={(event) => handleKeyboardOpen(event, onClick)}
      role="button"
      tabIndex={0}
    >
      <div className="analytics-panel-header">
        <div>
          <h3>Revenue Trend</h3>
          <p>Daily revenue across the last 30 days</p>
        </div>
        <span>{money(maxRevenue)} peak</span>
      </div>
      {points.length ? (
        <div className="analytics-line-chart">
          <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Revenue trend chart">
            <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} />
            <line x1={padding} y1={padding} x2={padding} y2={height - padding} />
            <path d={path} />
            {points.map((item, index) => {
              const x = padding + index * xStep;
              const y = height - padding - (Number(item.revenue || 0) / maxRevenue) * (height - padding * 2);
              return <circle key={item.date} cx={x} cy={y} r={index === points.length - 1 ? 5 : 3} />;
            })}
          </svg>
          <div className="analytics-chart-axis">
            <span>{points[0]?.date}</span>
            <span>{points[points.length - 1]?.date}</span>
          </div>
        </div>
      ) : (
        <EmptyBlock label="No revenue data yet" />
      )}
    </div>
  );
};

const MiniBarChart = ({ title, subtitle, items, valueKey, labelKey = 'name', formatter = number, onClick }) => {
  const maxValue = Math.max(...(items || []).map((item) => Number(item[valueKey] || 0)), 1);

  return (
    <div
      className="analytics-chart-panel analytics-clickable"
      onClick={onClick}
      onKeyDown={(event) => handleKeyboardOpen(event, onClick)}
      role="button"
      tabIndex={0}
    >
      <div className="analytics-panel-header">
        <div>
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </div>
        <BarChart3 size={22} />
      </div>
      {items?.length ? (
        <div className="analytics-bar-list">
          {items.map((item) => {
            const value = Number(item[valueKey] || 0);
            return (
              <div className="analytics-bar-row" key={`${title}-${item.product_id || item[labelKey]}`}>
                <div className="analytics-bar-copy">
                  <span>{item[labelKey]}</span>
                  <strong>{formatter(value)}</strong>
                </div>
                <div className="analytics-bar-track">
                  <div style={{ width: `${Math.max(5, (value / maxValue) * 100)}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyBlock label="No product data yet" />
      )}
    </div>
  );
};

const DonutChart = ({ items, onClick }) => {
  const total = (items || []).reduce((sum, item) => sum + Number(item.count || 0), 0);
  const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];
  let offset = 25;

  return (
    <div
      className="analytics-chart-panel analytics-clickable"
      onClick={onClick}
      onKeyDown={(event) => handleKeyboardOpen(event, onClick)}
      role="button"
      tabIndex={0}
    >
      <div className="analytics-panel-header">
        <div>
          <h3>Order Status</h3>
          <p>Current order pipeline</p>
        </div>
        <PieChart size={22} />
      </div>
      {total ? (
        <div className="analytics-donut-wrap">
          <svg className="analytics-donut" viewBox="0 0 42 42" role="img" aria-label="Order status breakdown">
            <circle cx="21" cy="21" r="15.915" />
            {items.map((item, index) => {
              const percent = (Number(item.count || 0) / total) * 100;
              const segment = (
                <circle
                  key={item.status}
                  cx="21"
                  cy="21"
                  r="15.915"
                  stroke={colors[index % colors.length]}
                  strokeDasharray={`${percent} ${100 - percent}`}
                  strokeDashoffset={offset}
                />
              );
              offset -= percent;
              return segment;
            })}
          </svg>
          <div className="analytics-donut-center">
            <strong>{number(total)}</strong>
            <span>orders</span>
          </div>
          <div className="analytics-legend">
            {items.map((item, index) => (
              <div key={item.status}>
                <i style={{ background: colors[index % colors.length] }} />
                <span>{item.status}</span>
                <strong>{item.count}</strong>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <EmptyBlock label="No orders yet" />
      )}
    </div>
  );
};

const DetailTable = ({ columns, rows, emptyLabel, onRowClick }) => (
  <div className="table-wrapper">
    <table className="analytics-table analytics-detail-table">
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column.key}>{column.label}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows?.length ? (
          rows.map((row, index) => (
            <tr
              key={row.id || row.product_id || row.user_id || row.date || index}
              className={onRowClick ? 'analytics-row-clickable' : ''}
              onClick={() => onRowClick?.(row)}
            >
              {columns.map((column) => (
                <td key={column.key}>
                  {column.render ? column.render(row, index) : row[column.key]}
                </td>
              ))}
            </tr>
          ))
        ) : (
          <tr>
            <td colSpan={columns.length}>{emptyLabel}</td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
);

const DetailDrawer = ({ view, onClose, onProductOpen }) => {
  if (!view) return null;

  return (
    <div className="analytics-detail-backdrop" onClick={onClose}>
      <section className="analytics-detail-panel" onClick={(event) => event.stopPropagation()}>
        <div className="analytics-detail-header">
          <div>
            <span className="analytics-eyebrow">{view.eyebrow || 'Analytics detail'}</span>
            <h2>{view.title}</h2>
            <p>{view.description}</p>
          </div>
          <button className="analytics-detail-close" onClick={onClose} type="button" aria-label="Close analytics detail">
            <X size={20} />
          </button>
        </div>

        {view.summary?.length > 0 && (
          <div className="analytics-detail-summary">
            {view.summary.map((item) => (
              <div key={item.label}>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>
        )}

        {view.productRows && (
          <div className="analytics-detail-hint">
            <ExternalLink size={16} />
            <span>Click any product row to open its product page.</span>
          </div>
        )}

        <DetailTable
          columns={view.columns}
          rows={view.rows}
          emptyLabel={view.emptyLabel || 'No detail rows available.'}
          onRowClick={view.productRows ? onProductOpen : undefined}
        />
      </section>
    </div>
  );
};

const Analytics = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeDetail, setActiveDetail] = useState(null);
  const isAdminRole = user?.role === 'admin' || user?.role === 'super_admin';

  useEffect(() => {
    if (!isAdminRole) {
      navigate('/dashboard');
      return;
    }

    const fetchMetrics = async () => {
      try {
        const res = await api.get('/analytics/dashboard');
        setMetrics(res.data);
      } catch (e) {
        console.error('Failed to fetch analytics', e);
        setError(e.response?.data?.detail || 'Failed to load analytics.');
      } finally {
        setLoading(false);
      }
    };

    fetchMetrics();
  }, [isAdminRole, navigate]);

  const topEngagementRows = useMemo(
    () => metrics?.product_engagement_table?.slice(0, 8) || [],
    [metrics]
  );

  const detailViews = useMemo(() => {
    if (!metrics) return {};

    const allOrders = metrics.all_orders || metrics.recent_orders || [];
    const customers = metrics.customers || metrics.active_customers || [];
    const engagementRows = metrics.product_engagement_table || [];
    const allSelling = metrics.all_selling_products || metrics.top_selling_products || [];
    const allViewed = metrics.all_viewed_products || metrics.most_viewed_products || [];
    const lowSelling = [...allSelling].sort((a, b) => (a.sold_quantity || 0) - (b.sold_quantity || 0));
    const leastViewed = [...engagementRows].sort((a, b) => (a.total_views || 0) - (b.total_views || 0));
    const orderTotal = Math.max(metrics.total_orders || 0, 1);

    const productColumns = [
      { key: 'name', label: 'Product', render: (row) => <><strong>{row.name}</strong><span>{row.sku || `PRODUCT-${row.product_id}`}</span></> },
      { key: 'sold_quantity', label: 'Sold', render: (row) => number(row.sold_quantity) },
      { key: 'revenue', label: 'Revenue', render: (row) => money(row.revenue) },
    ];

    const engagementColumns = [
      { key: 'name', label: 'Product', render: (row) => <><strong>{row.name}</strong><span>{row.sku || `PRODUCT-${row.product_id}`}</span></> },
      { key: 'total_views', label: 'Views', render: (row) => number(row.total_views) },
      { key: 'unique_viewers', label: 'Unique', render: (row) => number(row.unique_viewers) },
      { key: 'description_views', label: 'Reads', render: (row) => number(row.description_views) },
      { key: 'avg_duration_seconds', label: 'Avg time', render: (row) => seconds(row.avg_duration_seconds) },
      { key: 'customization_seconds', label: 'Custom', render: (row) => seconds(row.customization_seconds) },
      { key: 'model_3d_seconds', label: '3D', render: (row) => seconds(row.model_3d_seconds) },
    ];

    const orderColumns = [
      { key: 'id', label: 'Order', render: (row) => `ORD-${String(row.id).padStart(4, '0')}` },
      { key: 'customer', label: 'Customer' },
      { key: 'total', label: 'Total', render: (row) => money(row.total) },
      { key: 'status', label: 'Status', render: (row) => <em className="analytics-status-pill">{row.status}</em> },
      { key: 'created_at', label: 'Date', render: (row) => formatDate(row.created_at) },
    ];

    const customerColumns = [
      { key: 'name', label: 'Customer', render: (row) => <><strong>{row.name}</strong><span>{row.email}</span></> },
      { key: 'role', label: 'Role', render: (row) => <em className="analytics-status-pill">{row.role}</em> },
      { key: 'orders', label: 'Orders', render: (row) => number(row.orders) },
      { key: 'revenue', label: 'Revenue', render: (row) => money(row.revenue) },
      { key: 'engagements', label: 'Engagements', render: (row) => number(row.engagements) },
      { key: 'created_at', label: 'Joined', render: (row) => formatDate(row.created_at) },
    ];

    return {
      revenue: {
        title: 'Revenue detail',
        description: 'Daily revenue and order count for the current 30-day window.',
        rows: metrics.revenue_trend || [],
        columns: [
          { key: 'date', label: 'Date', render: (row) => formatDate(row.date) },
          { key: 'revenue', label: 'Revenue', render: (row) => money(row.revenue) },
          { key: 'orders', label: 'Orders', render: (row) => number(row.orders) },
        ],
        summary: [
          { label: 'Total revenue', value: money(metrics.total_revenue) },
          { label: 'Average order', value: money(metrics.avg_order_value) },
        ],
      },
      orders: {
        title: 'Order detail',
        description: 'Every order currently available to the admin, with customer, status, total, and date.',
        rows: allOrders,
        columns: orderColumns,
        summary: [
          { label: 'Total orders', value: number(metrics.total_orders) },
          { label: 'Revenue', value: money(metrics.total_revenue) },
        ],
      },
      customers: {
        title: 'Customer detail',
        description: 'Registered users with role, order count, revenue contribution, and engagement count.',
        rows: customers,
        columns: customerColumns,
        summary: [
          { label: 'Customers', value: number(metrics.total_customers || 0) },
          { label: 'Accounts', value: number(metrics.total_users || 0) },
        ],
      },
      productViews: {
        title: 'Product view detail',
        description: 'All tracked product attention, including repeat views, unique visitors, read signals, and time spent.',
        rows: engagementRows,
        columns: engagementColumns,
        productRows: true,
        summary: [
          { label: 'Total views', value: number(metrics.total_product_views) },
          { label: 'Average view', value: seconds(metrics.avg_product_view_seconds) },
        ],
      },
      orderStatus: {
        title: 'Order status breakdown',
        description: 'Order count by status with each status share of the full order pipeline.',
        rows: metrics.order_status_breakdown || [],
        columns: [
          { key: 'status', label: 'Status', render: (row) => <em className="analytics-status-pill">{row.status}</em> },
          { key: 'count', label: 'Orders', render: (row) => number(row.count) },
          { key: 'share', label: 'Share', render: (row) => `${Math.round((Number(row.count || 0) / orderTotal) * 100)}%` },
        ],
      },
      topSelling: {
        title: 'Top selling products',
        description: 'All products ranked by units sold.',
        rows: allSelling,
        columns: productColumns,
        productRows: true,
      },
      mostViewed: {
        title: 'Most viewed products',
        description: 'All products ranked by tracked page views.',
        rows: allViewed,
        columns: engagementColumns,
        productRows: true,
      },
      lowSelling: {
        title: 'Low selling products',
        description: 'Products ranked from lowest sold units upward.',
        rows: lowSelling,
        columns: productColumns,
        productRows: true,
      },
      leastViewed: {
        title: 'Least viewed products',
        description: 'Products ranked from lowest tracked attention upward.',
        rows: leastViewed,
        columns: engagementColumns,
        productRows: true,
      },
      model3d: {
        title: '3D model engagement',
        description: 'Products ranked by tracked 3D model interaction time.',
        rows: [...engagementRows].sort((a, b) => (b.model_3d_seconds || 0) - (a.model_3d_seconds || 0)),
        columns: engagementColumns,
        productRows: true,
      },
      customization: {
        title: 'Customization engagement',
        description: 'Products ranked by tracked customization exploration time.',
        rows: [...engagementRows].sort((a, b) => (b.customization_seconds || 0) - (a.customization_seconds || 0)),
        columns: engagementColumns,
        productRows: true,
      },
      descriptions: {
        title: 'Description read detail',
        description: 'Products ranked by description read/view signals.',
        rows: [...engagementRows].sort((a, b) => (b.description_views || 0) - (a.description_views || 0)),
        columns: engagementColumns,
        productRows: true,
      },
      productEngagement: {
        title: 'Product engagement detail',
        description: 'The full product engagement table behind the dashboard preview.',
        rows: engagementRows,
        columns: engagementColumns,
        productRows: true,
      },
      recentOrders: {
        title: 'All order records',
        description: 'The complete order list behind the recent orders panel.',
        rows: allOrders,
        columns: orderColumns,
      },
      activeCustomers: {
        title: 'Customer activity detail',
        description: 'All users ranked by order activity and tracked engagement.',
        rows: [...customers].sort((a, b) => ((b.orders || 0) + (b.engagements || 0)) - ((a.orders || 0) + (a.engagements || 0))),
        columns: customerColumns,
      },
    };
  }, [metrics]);

  if (loading) {
    return <div className="analytics-loading">Loading analytics...</div>;
  }

  if (error || !metrics) {
    return (
      <div className="analytics-error">
        <Activity size={38} />
        <h2>Analytics unavailable</h2>
        <p>{error || 'Dashboard data could not be loaded right now.'}</p>
      </div>
    );
  }

  return (
    <div className="analytics-page animate-fade-in">
      <div className="analytics-hero">
        <div>
          <span className="analytics-eyebrow">Admin analytics</span>
          <h2 className="text-gradient">Business performance dashboard</h2>
          <p>Sales, orders, product interest, and catalog engagement in one readable workspace.</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate('/orders')}>
          <ShoppingBag size={18} /> Review orders
        </button>
      </div>

      <section className="analytics-kpi-grid">
        <KpiCard icon={DollarSign} label="Revenue" value={money(metrics.total_revenue)} detail={`${money(metrics.avg_order_value)} avg order`} tone="green" onClick={() => setActiveDetail('revenue')} />
        <KpiCard icon={ShoppingBag} label="Orders" value={number(metrics.total_orders)} detail="All statuses included" tone="blue" onClick={() => setActiveDetail('orders')} />
        <KpiCard icon={Users} label="Customers" value={number(metrics.total_customers || metrics.total_users)} detail={`${number(metrics.total_users)} total accounts`} tone="purple" onClick={() => setActiveDetail('customers')} />
        <KpiCard icon={Eye} label="Product views" value={number(metrics.total_product_views)} detail={`${seconds(metrics.avg_product_view_seconds)} avg view`} tone="amber" onClick={() => setActiveDetail('productViews')} />
      </section>

      <section className="analytics-grid analytics-grid-main">
        <SalesLineChart data={metrics.revenue_trend} onClick={() => setActiveDetail('revenue')} />
        <DonutChart items={metrics.order_status_breakdown} onClick={() => setActiveDetail('orderStatus')} />
      </section>

      <section className="analytics-grid">
        <MiniBarChart
          title="Top Selling Products"
          subtitle="Units sold by product"
          items={metrics.top_selling_products}
          valueKey="sold_quantity"
          onClick={() => setActiveDetail('topSelling')}
        />
        <MiniBarChart
          title="Most Viewed Products"
          subtitle="Catalog attention before orders"
          items={metrics.most_viewed_products}
          valueKey="total_views"
          onClick={() => setActiveDetail('mostViewed')}
        />
        <MiniBarChart
          title="Low Selling Products"
          subtitle="Products that may need attention"
          items={metrics.low_selling_products}
          valueKey="sold_quantity"
          onClick={() => setActiveDetail('lowSelling')}
        />
        <MiniBarChart
          title="Least Viewed Products"
          subtitle="Products with low discovery"
          items={metrics.least_viewed_products}
          valueKey="total_views"
          onClick={() => setActiveDetail('leastViewed')}
        />
      </section>

      <section className="analytics-kpi-grid analytics-engagement-cards">
        <KpiCard icon={Sparkles} label="3D model time" value={seconds(metrics.customization_summary?.model_3d_seconds)} detail={`${number(metrics.customization_summary?.model_3d_events)} model events`} tone="blue" onClick={() => setActiveDetail('model3d')} />
        <KpiCard icon={Clock3} label="Customization time" value={seconds(metrics.customization_summary?.customization_seconds)} detail={`${number(metrics.customization_summary?.customization_events)} customization events`} tone="green" onClick={() => setActiveDetail('customization')} />
        <KpiCard icon={Activity} label="Description reads" value={number(metrics.customization_summary?.description_views)} detail="Product copy engagement" tone="purple" onClick={() => setActiveDetail('descriptions')} />
      </section>

      <section className="analytics-table-grid">
        <div
          className="analytics-table-panel analytics-clickable"
          onClick={() => setActiveDetail('productEngagement')}
          onKeyDown={(event) => handleKeyboardOpen(event, () => setActiveDetail('productEngagement'))}
          role="button"
          tabIndex={0}
        >
          <div className="analytics-panel-header">
            <div>
              <h3>Product Engagement</h3>
              <p>Views, unique visitors, repeat views, reading, 3D, and customization signals</p>
            </div>
          </div>
          <div className="table-wrapper">
            <table className="analytics-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Views</th>
                  <th>Unique</th>
                  <th>Repeat</th>
                  <th>Avg time</th>
                  <th>Total time</th>
                  <th>3D</th>
                  <th>Custom</th>
                </tr>
              </thead>
              <tbody>
                {topEngagementRows.length ? (
                  topEngagementRows.map((row) => (
                    <tr key={row.product_id}>
                      <td>
                        <strong>{row.name}</strong>
                        <span>{row.sku || `PRODUCT-${row.product_id}`}</span>
                      </td>
                      <td>{number(row.total_views)}</td>
                      <td>{number(row.unique_viewers)}</td>
                      <td>{number(row.repeat_logged_in_views)}</td>
                      <td>{seconds(row.avg_duration_seconds)}</td>
                      <td>{seconds(row.total_duration_seconds)}</td>
                      <td>{seconds(row.model_3d_seconds)}</td>
                      <td>{seconds(row.customization_seconds)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="8">No engagement data has been captured yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="analytics-side-stack">
          <div
            className="analytics-list-panel analytics-clickable"
            onClick={() => setActiveDetail('recentOrders')}
            onKeyDown={(event) => handleKeyboardOpen(event, () => setActiveDetail('recentOrders'))}
            role="button"
            tabIndex={0}
          >
            <div className="analytics-panel-header">
              <div>
                <h3>Recent Orders</h3>
                <p>Latest transactions</p>
              </div>
            </div>
            {metrics.recent_orders?.length ? (
              <div className="analytics-order-list">
                {metrics.recent_orders.map((order) => (
                  <div key={order.id}>
                    <span>ORD-{String(order.id).padStart(4, '0')}</span>
                    <strong>{money(order.total)}</strong>
                    <em>{order.status}</em>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyBlock label="No recent orders" />
            )}
          </div>

          <div
            className="analytics-list-panel analytics-clickable"
            onClick={() => setActiveDetail('activeCustomers')}
            onKeyDown={(event) => handleKeyboardOpen(event, () => setActiveDetail('activeCustomers'))}
            role="button"
            tabIndex={0}
          >
            <div className="analytics-panel-header">
              <div>
                <h3>Most Active Customers</h3>
                <p>Orders plus tracked engagement</p>
              </div>
            </div>
            {metrics.active_customers?.length ? (
              <div className="analytics-customer-list">
                {metrics.active_customers.map((customer) => (
                  <div key={customer.user_id}>
                    <div>
                      <strong>{customer.name}</strong>
                      <span>{customer.email}</span>
                    </div>
                    <em>{customer.orders} orders</em>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyBlock label="No active customer data" />
            )}
          </div>
        </div>
      </section>

      <DetailDrawer
        view={detailViews[activeDetail]}
        onClose={() => setActiveDetail(null)}
        onProductOpen={(row) => {
          setActiveDetail(null);
          navigate(`/products/${row.product_id}`);
        }}
      />
    </div>
  );
};

export default Analytics;
