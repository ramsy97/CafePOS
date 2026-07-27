'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { jsPDF } from 'jspdf';
import {
  DollarSign,
  TrendingUp,
  ShoppingCart,
  Download,
  FileText,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  Minus,
  Plus,
  Pencil,
  X,
  ImageUp,
  Users,
  ClipboardList,
  Menu as MenuIcon,
  ChevronDown,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts';
import { useAppStore } from '@/lib/store';
import { formatCurrency } from '@/lib/utils';

const COLORS = ['#f97316', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#06b6d4'];

export default function OwnerDashboard() {
  const [mounted, setMounted] = useState(false);
  const users = useAppStore((s) => s.users);
  const products = useAppStore((s) => s.products);
  const categories = useAppStore((s) => s.categories);
  const getAnalytics = useAppStore((s) => s.getAnalytics);
  const orders = useAppStore((s) => s.orders);
  const payments = useAppStore((s) => s.payments);
  const tables = useAppStore((s) => s.tables);
  const ingredients = useAppStore((s) => s.ingredients);
  const addProduct = useAppStore((s) => s.addProduct);
  const updateProduct = useAppStore((s) => s.updateProduct);
  const toggleProductAvailability = useAppStore((s) => s.toggleProductAvailability);

  const [activeTableTab, setActiveTableTab] = useState<'staff' | 'orders' | 'menu'>('orders');
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showProductModal, setShowProductModal] = useState(false);
  const [editProductId, setEditProductId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formCategoryId, setFormCategoryId] = useState(categories[0]?.id || '');
  const [formImage, setFormImage] = useState('');
  const [formAvailable, setFormAvailable] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.export-menu')) setShowExportMenu(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  if (!mounted) {
    return (
      <div className="space-y-4 md:space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Dashboard</h1>
            <p className="text-sm md:text-base text-muted-foreground">Loading...</p>
          </div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="p-4 md:p-6 rounded-2xl bg-card border border-border animate-pulse">
              <div className="h-4 bg-secondary rounded w-20 mb-2" />
              <div className="h-7 bg-secondary rounded w-28" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const analytics = getAnalytics();

  const totalRevenue = analytics.totalRevenue;
  const totalProfit = analytics.totalProfit;
  const profitMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

  const revenueChange =
    analytics.salesTrend.length >= 2
      ? (() => {
          const today = analytics.salesTrend[analytics.salesTrend.length - 1]?.revenue ?? 0;
          const yesterday = analytics.salesTrend[analytics.salesTrend.length - 2]?.revenue ?? 0;
          if (yesterday === 0) return { text: 'N/A', type: 'neutral' as const };
          const pct = ((today - yesterday) / yesterday) * 100;
          const sign = pct >= 0 ? '+' : '';
          return { text: `${sign}${pct.toFixed(1)}% vs yesterday`, type: pct > 0 ? ('positive' as const) : pct < 0 ? ('negative' as const) : ('neutral' as const) };
        })()
      : { text: 'N/A', type: 'neutral' as const };

  const lowStockCount = ingredients.filter((i) => i.stock <= i.minimumStock).length;

  const statCards = [
    {
      title: "Today's Revenue",
      value: formatCurrency(analytics.todayRevenue),
      icon: <DollarSign className="w-5 h-5 md:w-6 md:h-6" />,
      change: revenueChange.text,
      changeType: revenueChange.type,
      color: 'from-green-500 to-emerald-600',
    },
    {
      title: 'Total Transactions',
      value: analytics.totalTransactions.toString(),
      icon: <ShoppingCart className="w-5 h-5 md:w-6 md:h-6" />,
      change: `${orders.length} total orders`,
      changeType: 'neutral' as const,
      color: 'from-blue-500 to-cyan-600',
    },
    {
      title: 'Total Profit',
      value: formatCurrency(analytics.totalProfit),
      icon: <TrendingUp className="w-5 h-5 md:w-6 md:h-6" />,
      change: `${profitMargin.toFixed(1)}% margin`,
      changeType: profitMargin > 0 ? ('positive' as const) : profitMargin < 0 ? ('negative' as const) : ('neutral' as const),
      color: 'from-purple-500 to-pink-600',
    },
    {
      title: 'Low Stock Items',
      value: lowStockCount.toString(),
      icon: <AlertTriangle className="w-5 h-5 md:w-6 md:h-6" />,
      change: `${ingredients.length} total items`,
      changeType: lowStockCount > 0 ? 'negative' as const : 'positive' as const,
      color: 'from-orange-500 to-red-600',
    },
  ];

  const handleExportCSV = () => {
    const esc = (v: unknown) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const rows = orders.map((o) => {
      const payment = payments.find((p) => p.orderId === o.id);
      const d = new Date(o.createdAt);
      const table = tables.find((t) => t.id === o.tableId);
      const itemsCount = o.items.reduce((s, i) => s + i.quantity, 0);
      return [
        esc(o.orderNumber),
        esc(d.toLocaleDateString('id-ID')),
        esc(d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })),
        esc(table ? `#${table.number} ${table.name}` : 'Takeaway'),
        esc(itemsCount),
        esc(o.totalAmount),
        esc(payment?.method || '-'),
        esc(o.status),
      ];
    });

    const wb = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:x="urn:schemas-microsoft-com:office:excel">
<Styles>
  <Style ss:ID="header">
    <Font ss:Bold="1" ss:Size="10" ss:Color="#FFFFFF"/>
    <Interior ss:Color="#4472C4" ss:Pattern="Solid"/>
    <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
    <Borders>
      <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#8DB4E2"/>
      <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#8DB4E2"/>
      <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#8DB4E2"/>
      <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#8DB4E2"/>
    </Borders>
  </Style>
  <Style ss:ID="cell">
    <Font ss:Size="10"/>
    <Alignment ss:Vertical="Center"/>
    <Borders>
      <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D9D9D9"/>
      <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D9D9D9"/>
      <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D9D9D9"/>
      <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D9D9D9"/>
    </Borders>
  </Style>
  <Style ss:ID="alt">
    <Font ss:Size="10"/>
    <Interior ss:Color="#F2F2F2" ss:Pattern="Solid"/>
    <Alignment ss:Vertical="Center"/>
    <Borders>
      <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D9D9D9"/>
      <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D9D9D9"/>
      <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D9D9D9"/>
      <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D9D9D9"/>
    </Borders>
  </Style>
  <Style ss:ID="number">
    <Font ss:Size="10"/>
    <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
    <NumberFormat ss:Format="#,##0"/>
    <Borders>
      <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D9D9D9"/>
      <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D9D9D9"/>
      <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D9D9D9"/>
      <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D9D9D9"/>
    </Borders>
  </Style>
  <Style ss:ID="title">
    <Font ss:Bold="1" ss:Size="14" ss:Color="#4472C4"/>
    <Alignment ss:Horizontal="Left" ss:Vertical="Center"/>
  </Style>
</Styles>
<Worksheet ss:Name="Laporan">
<Table>
<Column ss:Width="110"/>
<Column ss:Width="100"/>
<Column ss:Width="80"/>
<Column ss:Width="120"/>
<Column ss:Width="60"/>
<Column ss:Width="90"/>
<Column ss:Width="100"/>
<Column ss:Width="90"/>
<Row ss:Height="24">
  <Cell ss:StyleID="title" ss:MergeAcross="7">
    <Data ss:Type="String">CafePOS - Laporan</Data>
  </Cell>
</Row>
<Row ss:Height="16">
  <Cell ss:StyleID="title" ss:Index="1" ss:MergeAcross="7">
    <Data ss:Type="String">Generated: ${new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })}</Data>
  </Cell>
</Row>
<Row ss:Height="6"/>
<Row ss:Height="22">
  ${['Order #', 'Date', 'Time', 'Table', 'Items', 'Amount', 'Payment', 'Status'].map((h) => `<Cell ss:StyleID="header"><Data ss:Type="String">${h}</Data></Cell>`).join('\n  ')}
</Row>
${rows.map((r, ri) =>
  `<Row ss:Height="20">
  ${r.map((c, ci) =>
    ci === 5
      ? `<Cell ss:StyleID="${ri % 2 === 0 ? 'number' : 'number'}"><Data ss:Type="Number">${c}</Data></Cell>`
      : `<Cell ss:StyleID="${ri % 2 === 0 ? 'cell' : 'alt'}"><Data ss:Type="String">${c}</Data></Cell>`
  ).join('\n  ')}
</Row>`
).join('\n')}
</Table>
</Worksheet>
</Workbook>`;

    const blob = new Blob([wb], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cafepos-report-${new Date().toISOString().split('T')[0]}.xls`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 14;
    const contentWidth = pageWidth - margin * 2;
    let y = margin;

    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('CafePOS - Laporan', margin, y);
    y += 7;
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    const now = new Date();
    doc.text(`Generated: ${now.toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })} ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`, margin, y);
    y += 12;

    const statData: { label: string; value: string }[] = [
      { label: 'Today Revenue', value: formatCurrency(analytics.todayRevenue) },
      { label: 'Total Revenue', value: formatCurrency(totalRevenue) },
      { label: 'Transactions', value: analytics.totalTransactions.toString() },
      { label: 'Total Profit', value: formatCurrency(totalProfit) },
      { label: 'Profit Margin', value: `${profitMargin.toFixed(1)}%` },
    ];

    const cols = 3;
    const cardW = contentWidth / cols;
    const cardH = 12;
    statData.forEach((s, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = margin + col * cardW;
      const cy = y + row * (cardH + 2);
      doc.setDrawColor(220);
      doc.setFillColor(245, 245, 245);
      doc.roundedRect(cx, cy, cardW - 1, cardH, 1, 1, 'FD');
      doc.setFontSize(6);
      doc.setFont('helvetica', 'normal');
      doc.text(s.label, cx + 2, cy + 4);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text(s.value, cx + 2, cy + cardH - 2);
    });
    y += Math.ceil(statData.length / cols) * (cardH + 2) + 8;

    const drawTable = (title: string, headers: string[], rows: string[][], startY: number) => {
      let cy = startY;
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text(title, margin, cy);
      cy += 7;

      const colWidths = Array.from({ length: headers.length }, () => contentWidth / headers.length);
      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.setFillColor(60, 60, 60);
      doc.setTextColor(255);
      headers.forEach((h, i) => {
        const x = margin + colWidths.slice(0, i).reduce((a, b) => a + b, 0);
        doc.rect(x, cy, colWidths[i], 6, 'F');
        doc.text(h, x + colWidths[i] / 2, cy + 4, { align: 'center' });
      });
      cy += 6;
      doc.setTextColor(0);
      doc.setFont('helvetica', 'normal');
      rows.slice(0, 30).forEach((row, ri) => {
        if (cy > 270) {
          doc.addPage();
          cy = margin;
        }
        if (ri % 2 === 0) {
          doc.setFillColor(248, 248, 248);
          for (let ci = 0; ci < headers.length; ci++) {
            const x = margin + colWidths.slice(0, ci).reduce((a, b) => a + b, 0);
            doc.rect(x, cy, colWidths[ci], 5, 'F');
          }
        }
        row.forEach((cell, i) => {
          const x = margin + colWidths.slice(0, i).reduce((a, b) => a + b, 0);
          doc.rect(x, cy, colWidths[i], 5);
          const align = i === 0 ? 'left' : i >= row.length - 2 ? 'right' : 'left';
          const tx = align === 'right' ? x + colWidths[i] - 1 : x + 1;
          doc.text(String(cell), tx, cy + 3.5, { align });
        });
        cy += 5;
      });
      return cy + 4;
    };

    const bestSellingData = analytics.bestSellingItems.map((item) => [
      item.name,
      String(item.count),
      formatCurrency(item.revenue),
    ]);
    y = drawTable('Best Selling Items', ['Item', 'Sold', 'Revenue'], bestSellingData, y);

    const ordersData = orders.slice(-20).reverse().map((o) => {
      const payment = payments.find((p) => p.orderId === o.id);
      const d = new Date(o.createdAt);
      return [
        o.orderNumber,
        d.toLocaleDateString('id-ID'),
        formatCurrency(o.totalAmount),
        payment?.method || '-',
        o.status,
      ];
    });
    drawTable('Recent Orders', ['Order #', 'Date', 'Amount', 'Payment', 'Status'], ordersData, y);

    doc.save(`cafepos-report-${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const resetForm = () => {
    setEditProductId(null);
    setFormName('');
    setFormDescription('');
    setFormPrice('');
    setFormCategoryId(categories[0]?.id || '');
    setFormImage('');
    setFormAvailable(true);
  };

  const handleOpenAdd = () => {
    resetForm();
    setShowProductModal(true);
  };

  const handleOpenEdit = (product: typeof products[0]) => {
    setEditProductId(product.id);
    setFormName(product.name);
    setFormDescription(product.description || '');
    setFormPrice(String(product.price));
    setFormCategoryId(product.categoryId);
    setFormImage(product.image || '');
    setFormAvailable(product.isAvailable);
    setShowProductModal(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setFormImage(ev.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProduct = () => {
    if (!formName.trim() || !formPrice || isNaN(Number(formPrice)) || Number(formPrice) <= 0) return;
    const productData = {
      name: formName.trim(),
      description: formDescription.trim(),
      price: Number(formPrice),
      categoryId: formCategoryId,
      image: formImage || undefined,
      isAvailable: formAvailable,
    };
    if (editProductId) {
      updateProduct(editProductId, productData);
    } else {
      addProduct(productData);
    }
    setShowProductModal(false);
    resetForm();
  };

  const ChangeIcon = ({ type }: { type: 'positive' | 'negative' | 'neutral' }) => {
    if (type === 'positive') return <ArrowUp className="inline w-3 h-3 text-green-500 dark:text-green-400" />;
    if (type === 'negative') return <ArrowDown className="inline w-3 h-3 text-red-500 dark:text-red-400" />;
    return <Minus className="inline w-3 h-3 text-gray-400 dark:text-gray-500" />;
  };

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Dashboard</h1>
          <p className="text-sm md:text-base text-muted-foreground">
            Welcome back! Here&apos;s what&apos;s happening today.
          </p>
        </div>
        <div className="relative export-menu">
          <button
            onClick={() => setShowExportMenu(!showExportMenu)}
            className="flex items-center gap-2 px-3 md:px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-xs md:text-sm font-medium"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Export</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          {showExportMenu && (
            <div className="absolute right-0 mt-2 w-40 bg-card rounded-xl shadow-2xl border border-border overflow-hidden z-50">
              <button
                onClick={() => { handleExportCSV(); setShowExportMenu(false); }}
                className="w-full flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-secondary transition-colors"
              >
                <Download className="w-4 h-4" />
                Export CSV
              </button>
              <button
                onClick={() => { handleExportPDF(); setShowExportMenu(false); }}
                className="w-full flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-secondary transition-colors"
              >
                <FileText className="w-4 h-4" />
                Export PDF
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {statCards.map((card, index) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="p-4 md:p-6 rounded-2xl bg-card border border-border card-hover"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-xs md:text-sm text-muted-foreground">{card.title}</p>
                <p className="text-base md:text-xl xl:text-2xl font-bold mt-1 md:mt-2 break-words">{card.value}</p>
              </div>
              <div className={`p-2 md:p-3 rounded-xl bg-gradient-to-br ${card.color} text-white shrink-0`}>
                {card.icon}
              </div>
            </div>
            <div className="mt-3 md:mt-4 flex items-center gap-1.5 flex-wrap min-w-0">
              <ChangeIcon type={card.changeType} />
              <span className="text-xs md:text-sm text-muted-foreground truncate">{card.change}</span>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-2 p-4 md:p-6 rounded-2xl bg-card border border-border"
        >
          <h3 className="text-base md:text-lg font-semibold mb-4">Sales Trend (7 Days)</h3>
            <ResponsiveContainer width="100%" height={240}>
            <LineChart data={analytics.salesTrend}>
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                }}
                formatter={(value: number) => [formatCurrency(value), 'Revenue']}
              />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="#f97316"
                strokeWidth={3}
                dot={{ fill: '#f97316', strokeWidth: 2 }}
                activeDot={{ r: 8 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="p-4 md:p-6 rounded-2xl bg-card border border-border"
        >
          <h3 className="text-base md:text-lg font-semibold mb-4">Category Breakdown</h3>
            <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie
                data={analytics.categoryBreakdown}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={4}
                dataKey="value"
              >
                {analytics.categoryBreakdown.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                }}
                formatter={(value: number) => [`${value}%`, 'Share']}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap gap-2 mt-2 md:mt-4">
            {analytics.categoryBreakdown.map((item, index) => (
              <div key={item.name} className="flex items-center gap-1.5 text-xs md:text-sm">
                <div
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: COLORS[index % COLORS.length] }}
                />
                <span>{item.name} ({item.value}%)</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="p-4 md:p-6 rounded-2xl bg-card border border-border"
        >
          <h3 className="text-base md:text-lg font-semibold mb-4">Peak Hours</h3>
            <ResponsiveContainer width="100%" height={240}>
            <BarChart data={analytics.peakHours}>
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
              <XAxis dataKey="hour" tick={{ fontSize: 12 }} tickFormatter={(h) => `${h}:00`} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                }}
                formatter={(value: number) => [value, 'Orders']}
                labelFormatter={(h) => `${h}:00`}
              />
              <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="p-4 md:p-6 rounded-2xl bg-card border border-border"
        >
          <h3 className="text-base md:text-lg font-semibold mb-4">Top Selling Items</h3>
          <div className="space-y-3 md:space-y-4">
            {analytics.bestSellingItems.length > 0 ? (
              analytics.bestSellingItems.map((item, index) => (
                <div key={item.name} className="flex items-center gap-3 md:gap-4">
                  <div className="flex items-center justify-center w-7 h-7 md:w-8 md:h-8 rounded-full bg-primary/10 text-primary font-semibold text-xs md:text-sm shrink-0">
                    {index + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-sm md:text-base truncate">{item.name}</p>
                      <p className="text-xs md:text-sm text-muted-foreground ml-2 shrink-0">{item.count} sold</p>
                    </div>
                    <div className="mt-1 h-1.5 md:h-2 bg-secondary rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-orange-500 to-red-500 rounded-full"
                        style={{ width: `${(item.count / (analytics.bestSellingItems[0]?.count || 1)) * 100}%` }}
                      />
                    </div>
                  </div>
                  <p className="text-xs md:text-sm font-medium shrink-0">{formatCurrency(item.revenue)}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">No sales data yet</p>
            )}
          </div>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        className="p-4 md:p-6 rounded-2xl bg-card border border-border"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex gap-1 p-1 rounded-xl bg-secondary">
            {[
              { key: 'orders' as const, icon: <ClipboardList className="w-4 h-4" />, label: 'Orders' },
              { key: 'menu' as const, icon: <MenuIcon className="w-4 h-4" />, label: 'Menu' },
              { key: 'staff' as const, icon: <Users className="w-4 h-4" />, label: 'Staff' },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTableTab(tab.key)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                  activeTableTab === tab.key
                    ? 'bg-card shadow-sm text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.icon}
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            ))}
          </div>
          {activeTableTab === 'menu' && (
            <button
              onClick={handleOpenAdd}
              className="flex items-center gap-2 px-3 md:px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-xs md:text-sm font-medium"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Add Menu</span>
            </button>
          )}
        </div>

        {activeTableTab === 'staff' && (
          <div className="overflow-x-auto -mx-4 md:mx-0">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground text-sm">Name</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground text-sm">Role</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground text-sm">Status</th>
                </tr>
              </thead>
              <tbody>
                {users.filter((u) => u.role !== 'CUSTOMER').map((user) => (
                  <tr key={user.id} className="border-b border-border last:border-0">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm shrink-0">
                          {user.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-sm truncate">{user.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-1 rounded-md bg-secondary text-xs font-medium">{user.role}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded-md text-xs font-medium ${user.isActive ? 'bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300' : 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300'}`}>
                        {user.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTableTab === 'orders' && (
          <div className="overflow-x-auto -mx-4 md:mx-0">
            <table className="w-full min-w-[450px]">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground text-sm">Order</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground text-sm">Amount</th>
                  <th className="text-center py-3 px-4 font-medium text-muted-foreground text-sm">Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.slice(-10).reverse().map((order) => (
                  <tr key={order.id} className="border-b border-border last:border-0">
                    <td className="py-3 px-4">
                      <p className="font-medium text-sm">{order.orderNumber}</p>
                      <p className="text-xs text-muted-foreground">
                        {order.items.reduce((s, i) => s + i.quantity, 0)} item{order.items.reduce((s, i) => s + i.quantity, 0) > 1 ? 's' : ''} &middot; {new Date(order.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-sm">{formatCurrency(order.totalAmount)}</td>
                    <td className="py-3 px-4 text-center">
                      <span className={`px-2 py-1 rounded-md text-xs font-medium ${
                        order.status === 'COMPLETED' ? 'bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300' :
                        order.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/50 dark:text-yellow-300' :
                        order.status === 'CANCELLED' ? 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300' :
                        'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300'
                      }`}>
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-muted-foreground text-sm">
                      No orders yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTableTab === 'menu' && (
          <div className="overflow-x-auto -mx-4 md:mx-0">
            <table className="w-full min-w-[450px]">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground text-sm">Menu</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground text-sm">Price</th>
                  <th className="text-center py-3 px-4 font-medium text-muted-foreground text-sm">Status</th>
                  <th className="text-center py-3 px-4 font-medium text-muted-foreground text-sm">Edit</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id} className="border-b border-border last:border-0">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-secondary overflow-hidden shrink-0">
                          {product.image ? (
                            <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-sm">
                              {categories.find((c) => c.id === product.categoryId)?.icon || '🍽'}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-sm truncate">{product.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {categories.find((c) => c.id === product.categoryId)?.name || '-'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-sm">{formatCurrency(product.price)}</td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => toggleProductAvailability(product.id)}
                        className={`px-2 py-1 rounded-md text-xs font-medium ${
                          product.isAvailable
                            ? 'bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300'
                            : 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300'
                        }`}
                      >
                        {product.isAvailable ? 'Available' : 'Unavailable'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => handleOpenEdit(product)}
                        className="p-2 rounded-lg hover:bg-secondary transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      <AnimatePresence>
        {showProductModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm sm:p-4"
            onClick={() => { setShowProductModal(false); resetForm(); }}
          >
            <motion.div
              initial={{ y: '100%', scale: 0.95 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: '100%', scale: 0.95 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="w-full sm:max-w-lg p-5 sm:p-6 bg-card sm:rounded-2xl rounded-t-2xl shadow-2xl border border-border max-h-[90dvh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg sm:text-xl font-bold">{editProductId ? 'Edit Menu' : 'Add Menu'}</h2>
                <button onClick={() => { setShowProductModal(false); resetForm(); }} className="p-2 rounded-lg hover:bg-secondary">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Name</label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Menu name"
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-secondary border border-border focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-muted-foreground">Description</label>
                  <textarea
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Brief description"
                    rows={2}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-secondary border border-border focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Price (Rp)</label>
                    <input
                      type="number"
                      value={formPrice}
                      onChange={(e) => setFormPrice(e.target.value)}
                      placeholder="0"
                      min="0"
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-secondary border border-border focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Category</label>
                    <select
                      value={formCategoryId}
                      onChange={(e) => setFormCategoryId(e.target.value)}
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-secondary border border-border focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                    >
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>{cat.icon} {cat.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-muted-foreground">Photo</label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <div className="mt-1 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-secondary hover:bg-secondary/80 transition-colors text-sm"
                    >
                      <ImageUp className="w-4 h-4" />
                      {formImage ? 'Change Photo' : 'Upload Photo'}
                    </button>
                    {formImage && (
                      <button
                        type="button"
                        onClick={() => setFormImage('')}
                        className="text-xs text-red-500 hover:text-red-600"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  {formImage && (
                    <div className="mt-2 w-24 h-24 rounded-xl overflow-hidden border border-border">
                      <img src={formImage} alt="Preview" className="w-full h-full object-cover" />
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <label className="text-sm font-medium text-muted-foreground">Available</label>
                  <button
                    type="button"
                    onClick={() => setFormAvailable(!formAvailable)}
                    className={`relative w-12 h-6 rounded-full transition-colors ${
                      formAvailable ? 'bg-green-500' : 'bg-secondary'
                    }`}
                  >
                    <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      formAvailable ? 'translate-x-6' : 'translate-x-0.5'
                    }`} />
                  </button>
                </div>
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => { setShowProductModal(false); resetForm(); }}
                  className="flex-1 py-2.5 rounded-xl bg-secondary font-medium text-sm hover:bg-secondary/80 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveProduct}
                  disabled={!formName.trim() || !formPrice || isNaN(Number(formPrice)) || Number(formPrice) <= 0}
                  className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium text-sm hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {editProductId ? 'Save Changes' : 'Add Menu'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
