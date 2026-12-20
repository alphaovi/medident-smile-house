import { useState, useEffect, useMemo } from "react";
import OverDueReportHeader from "./OverDueReportHeader";
import OverDueReportFilters from "./OverDueReportFilters";
import OverDueTable from "./OverDueTable";

const OverDues = () => {
  const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5002/api/v1";

  const [salesOrders, setSalesOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [selectedState, setSelectedState] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [selectedMonths, setSelectedMonths] = useState(1);
  const [loading, setLoading] = useState(true);

  // Load sales-orders & customers from backend
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [ordersRes, custRes] = await Promise.all([
          fetch(`${BASE_URL}/sales-orders`),
          fetch(`${BASE_URL}/customers`),
        ]);

        const ordersData = await ordersRes.json();
        const custData = await custRes.json();

        const ordersList = Array.isArray(ordersData)
          ? ordersData
          : ordersData.data || ordersData.result || [];
        const custList = Array.isArray(custData)
          ? custData
          : custData.data || custData.result || [];

        setSalesOrders(ordersList);
        setCustomers(custList);
      } catch (err) {
        console.error("Error fetching overdue report data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [BASE_URL]);

  // Customer lookup map for fast resolution
  const customerLookup = useMemo(() => {
    const map = {};
    customers.forEach((c) => {
      const id = String(c._id || c.id);
      map[id] = {
        customId: c.id || id.slice(-6).toUpperCase(),
        name: c.name || "Unnamed Customer",
        state: c.division || c.state || "Dhaka",
      };
    });
    return map;
  }, [customers]);

  // Dynamic State dropdown options
  const states = useMemo(() => {
    const stateSet = new Set();
    customers.forEach((c) => {
      if (c.division || c.state) stateSet.add(c.division || c.state);
    });
    salesOrders.forEach((o) => {
      if (o.stateOrRegion || o.state) stateSet.add(o.stateOrRegion || o.state);
    });
    return Array.from(stateSet);
  }, [customers, salesOrders]);

  // Dynamic Customer dropdown options (filtered by selectedState)
  const customerOptions = useMemo(() => {
    const filtered = !selectedState
      ? customers
      : customers.filter(
          (c) => (c.division || c.state || "Dhaka") === selectedState
        );
    return filtered.map((c) => ({
      id: String(c._id || c.id),
      name: c.name || "Unnamed Customer",
    }));
  }, [customers, selectedState]);

  // Combined Overdue & Filter calculation
  const filteredReports = useMemo(() => {
    if (!salesOrders.length) return [];

    const currentDate = new Date();
    const cutoffDate = new Date();
    cutoffDate.setMonth(currentDate.getMonth() - selectedMonths);

    const list = [];

    salesOrders.forEach((order) => {
      const cObj = order.customer;
      const cId =
        typeof cObj === "object" ? String(cObj?._id || cObj?.id) : String(cObj);
      if (!cId) return;

      const custInfo = customerLookup[cId] || {
        customId: cId.slice(-6).toUpperCase(),
        name:
          typeof cObj === "object"
            ? cObj.name || "Unnamed Customer"
            : "Unnamed Customer",
        state: order.stateOrRegion || order.state || "Dhaka",
      };

      const totalAmount = Number(order.grandTotal) || 0;
      const paidAmount =
        Array.isArray(order.payments) && order.payments.length > 0
          ? order.payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
          : Number(order.paidAmount) || 0;
      const adjustmentAmount = Number(order.customerRequestedDiscountTotal) || 0;
      const dueAmount = Math.max(0, totalAmount - paidAmount - adjustmentAmount);

      // 1. Must have an outstanding balance
      if (dueAmount <= 0) return;

      // 2. State filter
      const orderState = order.stateOrRegion || order.state || custInfo.state;
      if (selectedState && orderState !== selectedState) return;

      // 3. Customer filter
      if (selectedCustomer && cId !== selectedCustomer) return;

      // 4. Overdue Month calculation (deliveryDate or fallback to orderDate)
      const rawDate = order.deliveryDate || order.orderDate || order.createdAt;
      if (!rawDate) return;
      const deliveryDate = new Date(rawDate);
      if (isNaN(deliveryDate.getTime()) || deliveryDate > cutoffDate) return;

      list.push({
        id: order._id || order.id,
        customerId: custInfo.customId,
        customerName: custInfo.name,
        invoiceNo:
          order.invoiceNo ||
          order.orderNo ||
          (order._id ? `#${String(order._id).slice(-6).toUpperCase()}` : "-"),
        deliveryDate: rawDate,
        totalAmount,
        paidAmount,
        dueAmount,
      });
    });

    // Sort oldest overdue first
    list.sort((a, b) => new Date(a.deliveryDate) - new Date(b.deliveryDate));
    return list;
  }, [salesOrders, customerLookup, selectedState, selectedCustomer, selectedMonths]);

  const handleStateChange = (val) => {
    setSelectedState(val);
    setSelectedCustomer("");
  };

  const handleResetFilters = () => {
    setSelectedState("");
    setSelectedCustomer("");
    setSelectedMonths(1);
  };

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <OverDueReportHeader
          title="Overdue Accounts Report"
          subtitle="Filter outstanding balances by State, Customer Name, and Overdue Age"
          totalRecords={filteredReports.length}
        />

        <OverDueReportFilters
          states={states}
          customers={customerOptions}
          selectedState={selectedState}
          selectedCustomer={selectedCustomer}
          selectedMonths={selectedMonths}
          onStateChange={handleStateChange}
          onCustomerChange={setSelectedCustomer}
          onMonthChange={setSelectedMonths}
          onReset={handleResetFilters}
        />

        {loading ? (
          <div className="flex justify-center items-center py-16">
            <div className="text-slate-500 font-medium animate-pulse text-sm">
              Loading report data...
            </div>
          </div>
        ) : (
          <OverDueTable reports={filteredReports} />
        )}
      </div>
    </div>
  );
};

export default OverDues;