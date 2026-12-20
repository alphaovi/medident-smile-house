import { useState, useEffect, useMemo, useCallback } from "react";
import PaymentSummaryFilterBar from "./PaymentSummaryFilterBar";
import PaymentSummaryTable from "./PaymentSummaryTable";
import PaymentSummaryPrint from "./PaymentSummaryPrint";
import { bankDetailService } from "../../../../services/bankDetail/bankDetailService";
import { Loader2, AlertCircle, Printer } from "lucide-react";

const CHUNK_SIZE = 50;

const PaymentSummary = () => {
  const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5002/api/v1";

  const [salesOrders, setSalesOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [companyInfo, setCompanyInfo] = useState({
    name: "MEDIDENT",
    address: "Mirpur, Dhaka, Bangladesh",
    phone: "+880 1XXX-XXXXXX",
  });
  const [isLoading, setIsLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState(null);

  // Filter States
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedState, setSelectedState] = useState("ALL");
  const [selectedCustomer, setSelectedCustomer] = useState("ALL");

  // Incremental / Chunk Loading State
  const [visibleCount, setVisibleCount] = useState(CHUNK_SIZE);

  // Filter change handlers
  const handleFromDateChange = (val) => {
    setFromDate(val);
    setVisibleCount(CHUNK_SIZE);
  };

  const handleToDateChange = (val) => {
    setToDate(val);
    setVisibleCount(CHUNK_SIZE);
  };

  const handleStateChange = (val) => {
    setSelectedState(val);
    setSelectedCustomer("ALL");
    setVisibleCount(CHUNK_SIZE);
  };

  const handleCustomerChange = (val) => {
    setSelectedCustomer(val);
    setVisibleCount(CHUNK_SIZE);
  };

  // Load sales-orders, customers, and bank details
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [ordersRes, custRes, banksRes] = await Promise.all([
          fetch(`${BASE_URL}/sales-orders`),
          fetch(`${BASE_URL}/customers`),
          bankDetailService.getAllBankDetails().catch(() => []),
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
        setBankAccounts(Array.isArray(banksRes) ? banksRes : []);

        if (ordersList.length > 0 && ordersList[0].company) {
          setCompanyInfo({
            name: ordersList[0].company.name || "MEDIDENT",
            address: ordersList[0].company.address || "Mirpur, Dhaka, Bangladesh",
            phone: ordersList[0].company.phone || "+880 1XXX-XXXXXX",
          });
        }
      } catch (err) {
        console.error("Error fetching payment summary data:", err);
        setToastMessage("Failed to load payment summary data from database.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [BASE_URL]);

  // Date Formatter: dd-mm-yyyy
  const formatDate = (dateStr) => {
    if (!dateStr) return "-";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  };

  // Bank/Account Holder map (fallback using bankId)
  const bankMap = useMemo(() => {
    const map = {};
    bankAccounts.forEach((b) => {
      const id = String(b._id || b.id || "");
      if (id) {
        map[id] = b.accountName || b.ownerName || b.holderName || "-";
      }
    });
    return map;
  }, [bankAccounts]);

  // Helper: Resolve Account Holder from pay.bankDetails / pay.bankId
  const resolveAccountHolder = useCallback(
    (pay) => {
      if (pay.bankDetails && typeof pay.bankDetails === "object" && pay.bankDetails.accountName) {
        return pay.bankDetails.accountName;
      }

      if (pay.bankId) {
        const bId =
          typeof pay.bankId === "object"
            ? String(pay.bankId._id || pay.bankId.id)
            : String(pay.bankId);
        if (bankMap[bId]) {
          return bankMap[bId];
        }
      }

      return "-";
    },
    [bankMap]
  );

  // State options
  const stateOptions = useMemo(() => {
    const states = new Set();
    customers.forEach((c) => {
      if (c.division || c.state) states.add(c.division || c.state);
    });
    salesOrders.forEach((o) => {
      if (o.stateOrRegion || o.state) states.add(o.stateOrRegion || o.state);
    });
    return ["ALL", ...Array.from(states)];
  }, [customers, salesOrders]);

  // Customer options
  const customerOptions = useMemo(() => {
    const filtered =
      selectedState === "ALL"
        ? customers
        : customers.filter(
            (c) => (c.division || c.state || "Dhaka") === selectedState
          );
    return [
      { id: "ALL", name: "All Customers" },
      ...filtered.map((c) => ({ id: String(c._id || c.id), name: c.name })),
    ];
  }, [customers, selectedState]);

  // Customer lookup map
  const customerLookup = useMemo(() => {
    const map = {};
    customers.forEach((c) => {
      const id = String(c._id || c.id);
      map[id] = {
        customId: c.id || id.slice(-6).toUpperCase(),
        customerName: c.name || "Unnamed Customer",
        state: c.division || c.state || "Dhaka",
      };
    });
    return map;
  }, [customers]);

  // Flatten and filter all payments
  const filteredPayments = useMemo(() => {
    const rows = [];

    salesOrders.forEach((order) => {
      const cObj = order.customer;
      const cId =
        typeof cObj === "object" ? String(cObj?._id || cObj?.id) : String(cObj);
      if (!cId) return;

      const custInfo = customerLookup[cId] || {
        customId: cId.slice(-6).toUpperCase(),
        customerName:
          typeof cObj === "object"
            ? cObj.name || "Unnamed Customer"
            : "Unnamed Customer",
        state: order.stateOrRegion || order.state || "Dhaka",
      };

      // State filter
      if (selectedState !== "ALL" && custInfo.state !== selectedState) return;
      // Individual Customer filter
      if (selectedCustomer !== "ALL" && cId !== selectedCustomer) return;

      const orderPayments = Array.isArray(order.payments) ? order.payments : [];
      orderPayments.forEach((pay, pIdx) => {
        const rawDate = pay.date || order.orderDate;
        const payDate = rawDate ? new Date(rawDate) : null;

        // Date filter (From Date / To Date)
        const isWithinRange =
          (!fromDate || (payDate && payDate >= new Date(fromDate))) &&
          (!toDate || (payDate && payDate <= new Date(toDate + "T23:59:59")));

        if (!isWithinRange) return;

        const amount = Number(pay.amount) || 0;
        if (amount <= 0) return;

        rows.push({
          key: `${order._id}-${pIdx}`,
          date: rawDate,
          customId: custInfo.customId,
          customerName: custInfo.customerName,
          method: pay.paymentMethod || pay.method || "Cash",
          accountHolder: resolveAccountHolder(pay),
          amount,
        });
      });
    });

    // Latest payment first
    rows.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
    return rows;
  }, [
    salesOrders,
    customerLookup,
    resolveAccountHolder,
    fromDate,
    toDate,
    selectedState,
    selectedCustomer,
  ]);

  // Load remaining records in background after the first 50
  useEffect(() => {
    if (isLoading || visibleCount >= filteredPayments.length) return;

    const timer = setTimeout(() => {
      setVisibleCount((prev) =>
        Math.min(prev + CHUNK_SIZE, filteredPayments.length)
      );
    }, 250);

    return () => clearTimeout(timer);
  }, [visibleCount, filteredPayments.length, isLoading]);

  const displayedPayments = useMemo(
    () => filteredPayments.slice(0, visibleCount),
    [filteredPayments, visibleCount]
  );

  const isBackgroundLoading =
    !isLoading && visibleCount < filteredPayments.length;

  const totalAmount = useMemo(
    () => filteredPayments.reduce((sum, p) => sum + p.amount, 0),
    [filteredPayments]
  );

  const selectedCustomerName = useMemo(() => {
    if (selectedCustomer === "ALL") return "All Customers";
    return customerLookup[selectedCustomer]?.customerName || "Selected Customer";
  }, [selectedCustomer, customerLookup]);

  const handlePrint = () => {
    setTimeout(() => {
      window.print();
    }, 100);
  };

  return (
    <div className="w-full min-h-screen bg-slate-50 p-4 md:p-6 lg:p-8 relative">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-rose-600 text-white px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 animate-bounce print:hidden">
          <AlertCircle className="w-5 h-5 text-white" />
          <span className="text-sm font-semibold">{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="ml-2 hover:bg-rose-700 p-1 rounded-lg cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header Section with Print Button */}
      <div className="w-full flex flex-col md:flex-row md:items-center justify-between border-b border-slate-200 pb-5 gap-4 print:hidden mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            Payment Summary Report
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track customer payments, methods, and account holders directly from sales orders.
          </p>
        </div>
        {!isLoading && filteredPayments.length > 0 && (
          <button
            onClick={handlePrint}
            className="bg-slate-900 hover:bg-slate-800 text-white font-semibold px-6 py-2.5 rounded-2xl shadow-md flex items-center gap-2 transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Print Payment Summary
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="w-full print:hidden">
        <PaymentSummaryFilterBar
          fromDate={fromDate}
          setFromDate={handleFromDateChange}
          toDate={toDate}
          setToDate={handleToDateChange}
          selectedState={selectedState}
          setSelectedState={handleStateChange}
          selectedCustomer={selectedCustomer}
          setSelectedCustomer={handleCustomerChange}
          stateOptions={stateOptions}
          customerOptions={customerOptions}
        />
      </div>

      {/* Loading State or Table */}
      {isLoading ? (
        <div className="w-full bg-white rounded-2xl border border-slate-200 p-20 flex flex-col items-center justify-center shadow-sm print:hidden">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
          <p className="text-slate-600 font-semibold text-sm">
            Loading payment summary from database...
          </p>
        </div>
      ) : (
        <div className="w-full print:hidden">
          <PaymentSummaryTable
            payments={displayedPayments}
            totalAmount={totalAmount}
            isBackgroundLoading={isBackgroundLoading}
            totalCount={filteredPayments.length}
            formatDate={formatDate}
          />
        </div>
      )}

      {/* Print Component */}
      {!isLoading && filteredPayments.length > 0 && (
        <PaymentSummaryPrint
          selectedState={selectedState}
          selectedCustomer={selectedCustomer}
          selectedCustomerName={selectedCustomerName}
          companyInfo={companyInfo}
          fromDate={fromDate}
          toDate={toDate}
          payments={filteredPayments}
          totalAmount={totalAmount}
        />
      )}
    </div>
  );
};

export default PaymentSummary;