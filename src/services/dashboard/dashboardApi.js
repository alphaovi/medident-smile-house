const BASE_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "https://alphaovi-medident-backend.vercel.app/api/v1";

const getStoredToken = () => {
  const keys = ["accessToken", "token", "authToken", "jwt", "medidentToken"];
  for (const key of keys) {
    const val = sessionStorage.getItem(key) || localStorage.getItem(key);
    if (val && val !== "undefined" && val !== "null") {
      return val.replace(/^"|"$/g, "").trim();
    }
  }
  for (let i = 0; i < sessionStorage.length; i++) {
    const k = sessionStorage.key(i);
    if (!k) continue;
    try {
      const parsed = JSON.parse(sessionStorage.getItem(k) || "");
      const nested =
        parsed?.accessToken || parsed?.token || parsed?.data?.accessToken;
      if (typeof nested === "string" && nested.startsWith("eyJ")) return nested;
    } catch {
      // Invalid JSON in sessionStorage, safely ignore
    }
  }
  return "";
};

const fetchEndpoint = async (path, fallback = []) => {
  try {
    const token = getStoredToken();
    const res = await fetch(`${BASE_URL}${path}`, {
      method: "GET",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!res.ok) return fallback;
    const json = await res.json();
    return json?.data ?? fallback;
  } catch (err) {
    console.error(`Failed to fetch ${path}:`, err);
    return fallback;
  }
};

export const fetchDashboardOverviewData = async () => {
  const [salesOrders, expenses, banks, inventories, purchaseOrders, plReport] =
    await Promise.all([
      fetchEndpoint("/sales-orders", []),
      fetchEndpoint("/expense", []),
      fetchEndpoint("/banks-detail", []),
      fetchEndpoint("/inventory", []),
      fetchEndpoint("/purchase-orders", []),
      fetchEndpoint("/financial-reports/profit-loss", {}),
    ]);

  const ordersList = Array.isArray(salesOrders) ? salesOrders : [];
  const expenseList = Array.isArray(expenses) ? expenses : [];
  const banksList = Array.isArray(banks) ? banks : [];
  const inventoryList = Array.isArray(inventories) ? inventories : [];
  const poList = Array.isArray(purchaseOrders) ? purchaseOrders : [];

  const now = new Date();
  const currMonth = now.getMonth();
  const currYear = now.getFullYear();
  const prevDate = new Date(currYear, currMonth - 1, 1);
  const prevMonth = prevDate.getMonth();
  const prevYear = prevDate.getFullYear();

  // Last 6 months map তৈরি (একবার লুপে সব ডাটা প্রসেস করার জন্য)
  const monthlyMap = new Map();
  for (let i = 5; i >= 0; i--) {
    const target = new Date(currYear, currMonth - i, 1);
    const key = `${target.getFullYear()}-${target.getMonth()}`;
    monthlyMap.set(key, {
      month: target.toLocaleDateString("en-US", { month: "short" }),
      income: 0,
      expense: 0,
    });
  }

  let thisMonthSales = 0;
  let lastMonthSales = 0;
  let thisMonthOrdersCount = 0;
  const pendingSalesOrders = [];

  for (const order of ordersList) {
    const status = String(order.status || "").toLowerCase();
    if (status === "pending") pendingSalesOrders.push(order);
    if (status === "cancelled") continue;

    const d = new Date(order.orderDate || order.createdAt);
    if (isNaN(d.getTime())) continue; // Invalid date skip

    const total = Number(order.grandTotal || 0);
    const m = d.getMonth();
    const y = d.getFullYear();

    if (m === currMonth && y === currYear) {
      thisMonthSales += total;
      thisMonthOrdersCount += 1;
    } else if (m === prevMonth && y === prevYear) {
      lastMonthSales += total;
    }

    const key = `${y}-${m}`;
    if (monthlyMap.has(key)) {
      monthlyMap.get(key).income += total;
    }
  }

  const pendingExpenses = [];
  for (const exp of expenseList) {
    const status = String(exp.status || "").toLowerCase();
    if (status === "pending") {
      pendingExpenses.push(exp);
      continue;
    }
    // ব্যাকএন্ড অনুযায়ী "approve" বা "approved" দুটোই হ্যান্ডেল করা হলো
    if (status !== "approve" && status !== "approved") continue;

    const d = new Date(exp.date || exp.createdAt);
    if (isNaN(d.getTime())) continue;

    const key = `${d.getFullYear()}-${d.getMonth()}`;
    if (monthlyMap.has(key)) {
      monthlyMap.get(key).expense += Number(exp.amount || 0);
    }
  }

  const monthlyChart = Array.from(monthlyMap.values()).map((item) => ({
    month: item.month,
    income: Number(item.income.toFixed(2)),
    expense: Number(item.expense.toFixed(2)),
  }));

  const salesGrowthPct =
    lastMonthSales > 0
      ? Number((((thisMonthSales - lastMonthSales) / lastMonthSales) * 100).toFixed(1))
      : thisMonthSales > 0
        ? 100
        : 0;

  const lowStockItems = inventoryList
    .filter((inv) => Number(inv.currentStock ?? 0) <= 10)
    .sort((a, b) => Number(a.currentStock ?? 0) - Number(b.currentStock ?? 0))
    .slice(0, 6);

  const onTransitPurchases = poList.filter(
    (po) => String(po.status || "").toLowerCase() === "on transit",
  );

  const recentOrders = [...ordersList]
    .sort(
      (a, b) =>
        new Date(b.orderDate || b.createdAt || 0) -
        new Date(a.orderDate || a.createdAt || 0),
    )
    .slice(0, 6);

  const bs = plReport?.balanceSheetOverview || {
    assets: {},
    liabilities: {},
    equity: {},
  };

  return {
    kpis: {
      cashAndBankBalance: Number(bs.assets?.cashAndBankBalance || 0),
      accountsReceivable: Number(bs.assets?.netAccountsReceivable || 0),
      totalLiabilities: Number(bs.liabilities?.totalLiabilities || 0),
      thisMonthSales: Number(thisMonthSales.toFixed(2)),
      thisMonthOrdersCount,
      salesGrowthPct,
      netProfitAllTime: Number(plReport?.netResult?.netProfitOrLoss || 0),
      closingInventoryValue: Number(bs.assets?.closingInventoryValue || 0),
    },
    monthlyChart,
    lowStockItems,
    pendingActions: {
      pendingExpensesCount: pendingExpenses.length,
      pendingExpensesAmount: pendingExpenses.reduce(
        (s, e) => s + Number(e.amount || 0),
        0,
      ),
      onTransitPurchasesCount: onTransitPurchases.length,
      onTransitPurchasesAmount: onTransitPurchases.reduce(
        (s, p) => s + Number(p.grandTotal || 0),
        0,
      ),
      pendingSalesOrdersCount: pendingSalesOrders.length,
    },
    recentOrders,
    banks: banksList,
  };
};