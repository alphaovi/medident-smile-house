// PurchaseOrderList.jsx
import { useState, useEffect } from "react";
import { FileText, ShoppingBag, CheckCircle2, Printer, X } from "lucide-react";
import { toast, ToastContainer } from "react-toastify";
import  "react-toastify/dist/ReactToastify.css";
import PurchaseOrderTable from "./PurchaseOrderTable";
import EditPurchaseOrderModal from "./EditPurchaseOrderModal";
import GlobalStatementPrint from "../../../SharedPages/GlobalStatementPrint/GlobalStatementPrint";
import { supplierService } from "../../../../services/supplierService/supplierService";
import { AuthService } from "../../../../services/auth/auth.service";

const PurchaseOrderList = ({ orders, loading, products, productsGroupSubgroup, updateMutation }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [activeTab, setActiveTab] = useState("purchase-order");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [suppliers, setSuppliers] = useState([]);

  // Print states
  const [userPhone, setUserPhone] = useState("");
  const [printConfig, setPrintConfig] = useState({
    mode: "ordered", // "ordered" | "received" | "all" | "single"
    singleOrder: null,
  });

  useEffect(() => {
    const currentUser = AuthService.getCurrentUser?.();
    const storedPhone =
      currentUser?.phone ||
      currentUser?.phoneNumber ||
      currentUser?.mobile ||
      currentUser?.contactNumber ||
      "";

    if (storedPhone) {
      setUserPhone(storedPhone);
    } else if (AuthService.getMe) {
      AuthService.getMe()
        .then((me) => {
          const userObj = me?.user || me;
          const fetchedPhone =
            userObj?.phone ||
            userObj?.phoneNumber ||
            userObj?.mobile ||
            userObj?.contactNumber ||
            "";
          if (fetchedPhone) setUserPhone(fetchedPhone);
        })
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    const fetchSuppliers = async () => {
      try {
        const res = await supplierService.getAllSuppliers();
        let supData = res;
        if (res && typeof res.json === "function") {
          supData = await res.json();
        }
        const extractedSuppliers = Array.isArray(supData) ? supData : (supData?.data || supData?.result || []);
        setSuppliers(extractedSuppliers);
      } catch (err) {
        console.error("Error fetching suppliers:", err);
      }
    };
    fetchSuppliers();
  }, []);

  const getOrderId = (ord) => ord?.purchaseId || ord?.orderID || ord?.orderNo || ord?.id || ord?._id;

  // Helper to get clean YYYY-MM-DD date string from order
  const getOrderDateStr = (order) => {
    const rawDate = order?.orderDate || order?.purchaseDate || "";
    if (!rawDate || rawDate === "N/A") return "";
    return typeof rawDate === "string" ? rawDate.split("T")[0] : new Date(rawDate).toISOString().split("T")[0];
  };

  // Date range checker
  const isWithinDateRange = (order) => {
    if (!fromDate && !toDate) return true;
    const oDate = getOrderDateStr(order);
    if (!oDate) return false;
    if (fromDate && oDate < fromDate) return false;
    if (toDate && oDate > toDate) return false;
    return true;
  };

  const handleStatusChangeDirect = async (orderKey, newStatus) => {
    const targetOrder = orders.find((ord) => getOrderId(ord) === orderKey || ord._id === orderKey);
    if (!targetOrder) return;

    const purchaseIdKey = targetOrder.purchaseId || orderKey;
    
    updateMutation.mutate({
      id: purchaseIdKey,
      orderData: { status: newStatus }
    }, {
      onSuccess: () => {
        toast.success(`Order status updated to "${newStatus}"!`);
      }
    });
  };

  const handleOpenEditModal = (order) => {
    setEditingOrder(order);
    setIsModalOpen(true);
  };

  const handleSaveOrder = async (updatedData) => {
    const orderId = updatedData.purchaseId || getOrderId(updatedData);
    updateMutation.mutate({
      id: orderId,
      orderData: updatedData
    }, {
      onSuccess: () => {
        toast.success("Purchase order updated successfully!");
      }
    });
  };

  const resolveSupplierInfo = (order) => {
    const rawSupplierRef = order?.supplierName || order?.supplier;
    if (typeof rawSupplierRef === "object" && rawSupplierRef !== null) {
      return {
        name: rawSupplierRef.supplierName || rawSupplierRef.name || "N/A",
        address: rawSupplierRef.address || "N/A",
        phone: rawSupplierRef.phone || "",
        id: rawSupplierRef.supplierId || "",
      };
    }
    const matchedSupplier = Array.isArray(suppliers)
      ? suppliers.find(
          (s) =>
            String(s._id) === String(rawSupplierRef) ||
            String(s.supplierId) === String(rawSupplierRef)
        )
      : null;

    return {
      name: matchedSupplier?.supplierName || matchedSupplier?.name || rawSupplierRef || "N/A",
      address: matchedSupplier?.address || "N/A",
      phone: matchedSupplier?.phone || "",
      id: matchedSupplier?.supplierId || "",
    };
  };

  const calculateOrderTotal = (order) => {
    let calculatedTotal = 0;
    const listItems = order.purchasedItems || order.items || [];
    if (Array.isArray(listItems)) {
      const subtotal = listItems.reduce(
        (sum, item) => sum + ((item.orderQty || item.orderQuantity || 0) * (item.unitPrice || item.price || 0)),
        0
      );
      const exp = order.expenses || {};
      const ship = Number(order.shippingCost ?? exp.shippingCost ?? exp.shipping ?? 0);
      const trans = Number(order.transitCost ?? exp.transitCost ?? exp.transit ?? 0);
      const other = Number(order.otherCost ?? exp.otherCost ?? exp.other ?? 0);
      let vat = Number(order.vatValue ?? exp.vatValue ?? exp.vatAmount ?? exp.vat ?? 0);

      if ((order.vatType || exp.vatType) === "percent" || (order.vatType || exp.vatType) === "%") {
        vat = (subtotal * vat) / 100;
      }

      calculatedTotal = subtotal + ship + trans + other + vat;
    }

    return Number(
      order.totalAmount ??
      order.grandTotal ??
      order.total ??
      order.totals?.grandTotal ??
      order.amount ??
      calculatedTotal
    ) || 0;
  };

  const filteredOrders = Array.isArray(orders) ? orders.filter((order) => {
    const oId = getOrderId(order) || "";
    const rawSup = order.supplierName || order.supplier;
    const foundSup = suppliers.find(s => String(s._id) === String(rawSup) || String(s.supplierId) === String(rawSup));
    const sName = foundSup?.supplierName || foundSup?.name || (typeof rawSup === "object" ? (rawSup?.supplierName || rawSup?.name || "") : (rawSup || ""));

    const matchesSearch = 
      oId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sName.toLowerCase().includes(searchTerm.toLowerCase());

    const status = (order.status || "Ordered").toLowerCase();
    
    let matchesTab = true;
    if (activeTab === "purchase-order") {
      matchesTab = status === "ordered" || status === "on transit";
    } else if (activeTab === "received") {
      matchesTab = status === "received";
    }

    const matchesDate = isWithinDateRange(order);

    return matchesSearch && matchesTab && matchesDate;
  }) : [];

  // Trigger Report Print (Ordered / Received / All)
  const handleTriggerReportPrint = (mode) => {
    setPrintConfig({ mode, singleOrder: null });
    setTimeout(() => {
      window.print();
    }, 300);
  };

  // Trigger Single Order Print
  const handlePrintSingleOrder = (order) => {
    setPrintConfig({ mode: "single", singleOrder: order });
    setTimeout(() => {
      window.print();
    }, 300);
  };

  // Build Print Data based on active printConfig & Date Filter
  const buildPrintProps = () => {
    const allOrdersList = Array.isArray(orders) ? orders : [];

    // 1. Individual Purchase Order Print
    if (printConfig.mode === "single" && printConfig.singleOrder) {
      const ord = printConfig.singleOrder;
      const orderId = getOrderId(ord) || "N/A";
      const supInfo = resolveSupplierInfo(ord);
      const rawStatus = (ord.status || "Ordered").toUpperCase();
      const orderDateStr = getOrderDateStr(ord) || "N/A";
      const receiveDateStr = ord.expectedReceiveDate || ord.expectedDate || (ord.expectedDeliveryDate ? ord.expectedDeliveryDate.split("T")[0] : "N/A");

      const itemList = ord.purchasedItems || ord.items || [];
      const singleColumns = [
        { key: "sl", label: "SL", align: "center" },
        { key: "productName", label: "Product Name", align: "left" },
        { key: "qty", label: "Order Qty", align: "center" },
        { key: "price", label: "Unit Price", align: "right" },
        { key: "weight", label: "Weight (kg)", align: "center" },
        { key: "unitCost", label: "Unit Cost", align: "right" },
        { key: "totalCost", label: "Total Cost", align: "right" },
      ];

      const singleRows = itemList.map((item, idx) => {
        const prodRef = item.product || item.productId;
        const matchedProd = products.find(
          (p) => String(p._id || p.productId || p.id) === String(typeof prodRef === "object" ? prodRef?._id : prodRef)
        );
        const prodName =
          (typeof prodRef === "object" ? (prodRef?.productName || prodRef?.name) : "") ||
          item.productName ||
          matchedProd?.productName ||
          matchedProd?.name ||
          "N/A";

        const qty = Number(item.orderQuantity ?? item.orderQty ?? item.quantity ?? 0);
        const price = Number(item.price ?? item.unitPrice ?? 0);
        const weight = Number(item.weight ?? item.unitWeight ?? 0);
        const unitCost = Number(item.unitCost ?? item.unitCostAfterCalc ?? price);
        const totalCost = Number(item.totalCost ?? item.totalWithShipping ?? (qty * price));

        return {
          sl: idx + 1,
          productName: prodName,
          qty,
          price: `৳ ${price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          weight: `${(qty * weight).toFixed(2)}`,
          unitCost: `৳ ${unitCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          totalCost: `৳ ${totalCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        };
      });

      const exp = ord.expenses || {};
      const shipping = Number(ord.shippingCost ?? exp.shippingCost ?? exp.shipping ?? 0);
      const transit = Number(ord.transitCost ?? exp.transitCost ?? exp.transit ?? 0);
      const other = Number(ord.otherCost ?? exp.otherCost ?? exp.other ?? 0);
      const baseSub = Number(ord.baseSubtotal ?? 0);
      const grandTot = calculateOrderTotal(ord);

      const singleSummary = [
        ...(baseSub > 0 ? [{ label: "Base Subtotal", value: `৳ ${baseSub.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` }] : []),
        ...(shipping > 0 ? [{ label: "Shipping Cost", value: `৳ ${shipping.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` }] : []),
        ...(transit > 0 ? [{ label: "Transit Cost", value: `৳ ${transit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` }] : []),
        ...(other > 0 ? [{ label: "Other Cost", value: `৳ ${other.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` }] : []),
        {
          label: "Grand Total",
          value: `৳ ${grandTot.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          isBold: true,
        },
      ];

      return {
        reportTitle: `PURCHASE ORDER INVOICE (${orderId})`,
        clientInfo: {
          name: supInfo.name,
          address: supInfo.address,
          phone: supInfo.phone,
          accountId: orderId,
        },
        metaInfo: {
          periodFrom: orderDateStr,
          periodTo: receiveDateStr,
          currency: "Bangladeshi Taka (BDT)",
          statusFilter: rawStatus,
        },
        columns: singleColumns,
        rows: singleRows,
        summaryRows: singleSummary,
        showMetaInfo: true,
      };
    }

    // 2. Bulk Report Print ("ordered" | "received" | "all") respecting Date Filter
    const targetOrders = allOrdersList.filter((order) => {
      if (!isWithinDateRange(order)) return false;

      const status = (order.status || "Ordered").toLowerCase();
      if (printConfig.mode === "ordered") {
        return status === "ordered" || status === "on transit";
      }
      if (printConfig.mode === "received") {
        return status === "received";
      }
      return true; // "all" -> Ordered, On Transit, Received sob
    });

    const reportColumns = [
      { key: "sl", label: "SL", align: "center" },
      { key: "orderNo", label: "Order No", align: "left" },
      { key: "supplier", label: "Supplier Name", align: "left" },
      { key: "orderDate", label: "Order Date", align: "center" },
      { key: "receiveDate", label: "Receive Date", align: "center" },
      { key: "status", label: "Status", align: "center" },
      { key: "totalAmount", label: "Total Amount", align: "right" },
    ];

    let grandTotalSum = 0;

    const reportRows = targetOrders.map((order, idx) => {
      const orderKey = getOrderId(order) || `PO-${idx + 1}`;
      const supInfo = resolveSupplierInfo(order);
      const rawStatus = (order.status || "Ordered").replace(/\b\w/g, (c) => c.toUpperCase());
      const amt = calculateOrderTotal(order);
      grandTotalSum += amt;

      return {
        sl: idx + 1,
        orderNo: orderKey,
        supplier: supInfo.name,
        orderDate: getOrderDateStr(order) || "N/A",
        receiveDate: order.expectedReceiveDate || order.expectedDate || "N/A",
        status: rawStatus,
        totalAmount: `৳ ${amt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      };
    });

    const titleMap = {
      ordered: "PURCHASE ORDERED REPORT",
      received: "PURCHASE RECEIVED REPORT",
      all: "ALL PURCHASE ORDERS REPORT (ORDERED & RECEIVED)",
    };

    const dateRangeLabel =
      fromDate || toDate
        ? ` (${fromDate || "Start"} to ${toDate || "Present"})`
        : "";

    const reportSummary = [
      {
        label: "Total Orders",
        value: `${targetOrders.length} Orders`,
        isBold: false,
      },
      {
        label: "Grand Total Amount",
        value: `৳ ${grandTotalSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        isBold: true,
      },
    ];

    return {
      reportTitle: `${titleMap[printConfig.mode] || "PURCHASE ORDER REPORT"}${dateRangeLabel}`,
      columns: reportColumns,
      rows: reportRows,
      summaryRows: reportSummary,
      showMetaInfo: false,
    };
  };

  const activePrintProps = buildPrintProps();

  return (
    <>
      <div className="bg-base-100 rounded-2xl border border-base-300 shadow-sm overflow-hidden p-6 print:hidden">
        <ToastContainer position="top-right" autoClose={2000} limit={1} />

        {/* Top Header + Print Report Buttons */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <FileText className="size-5 text-teal-600" />
              Purchase Order History
            </h2>
            <p className="text-sm text-base-content/70 mt-0.5">
              View, update status, edit, and print your batch purchase orders seamlessly.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeTab === "purchase-order" ? (
              <button
                type="button"
                onClick={() => handleTriggerReportPrint("ordered")}
                disabled={loading}
                className="btn btn-sm bg-teal-600 hover:bg-teal-700 text-white border-0 shadow-sm gap-1.5"
              >
                <Printer className="size-4" />
                Print Purchase Ordered Report
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleTriggerReportPrint("received")}
                disabled={loading}
                className="btn btn-sm bg-teal-600 hover:bg-teal-700 text-white border-0 shadow-sm gap-1.5"
              >
                <Printer className="size-4" />
                Print Purchase Received Report
              </button>
            )}

            <button
              type="button"
              onClick={() => handleTriggerReportPrint("all")}
              disabled={loading || orders.length === 0}
              className="btn btn-sm bg-slate-800 hover:bg-slate-900 text-white border-0 shadow-sm gap-1.5"
            >
              <Printer className="size-4" />
              Print All
            </button>
          </div>
        </div>

        {/* Search, Date Filter & Tabs Bar */}
        <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3 mb-5 bg-base-200/50 p-3 rounded-xl border border-base-300">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
            <div className="relative w-full sm:w-64">
              <input
                type="text"
                placeholder="Search by Order ID or Supplier..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input input-bordered input-sm w-full pl-3 text-sm focus:outline-none focus:border-teal-600 bg-base-100"
              />
            </div>

            {/* 🟢 Date Range Filter */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-base-content/70">From:</span>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="input input-bordered input-sm text-xs bg-base-100 focus:outline-none focus:border-teal-600"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-base-content/70">To:</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="input input-bordered input-sm text-xs bg-base-100 focus:outline-none focus:border-teal-600"
                />
              </div>

              {(fromDate || toDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setFromDate("");
                    setToDate("");
                  }}
                  className="btn btn-xs btn-ghost text-rose-600 hover:bg-rose-50 gap-1"
                  title="Clear Date Filter"
                >
                  <X className="size-3.5" /> Clear
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 justify-end">
            <button
              onClick={() => setActiveTab("purchase-order")}
              className={`btn btn-sm px-4 font-semibold ${
                activeTab === "purchase-order"
                  ? "bg-teal-600 text-white hover:bg-teal-700 border-0 shadow-sm"
                  : "btn-ghost bg-base-100 border border-base-300 text-base-content/70 hover:bg-base-200"
              }`}
            >
              <ShoppingBag className="size-4 mr-1.5" /> Purchase Order
            </button>

            <button
              onClick={() => setActiveTab("received")}
              className={`btn btn-sm px-4 font-semibold ${
                activeTab === "received"
                  ? "bg-teal-600 text-white hover:bg-teal-700 border-0 shadow-sm"
                  : "btn-ghost bg-base-100 border border-base-300 text-base-content/70 hover:bg-base-200"
              }`}
            >
              <CheckCircle2 className="size-4 mr-1.5" /> Purchase Received
            </button>
          </div>
        </div>

        <PurchaseOrderTable
          orders={filteredOrders}
          loading={loading}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          onStatusChange={handleStatusChangeDirect}
          onEditOrder={handleOpenEditModal}
          onPrintOrder={handlePrintSingleOrder}
          suppliers={suppliers}
        />

        <EditPurchaseOrderModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setEditingOrder(null);
          }}
          products={products}
          productsGroupSubgroup={productsGroupSubgroup}
          onSaveStoreProduct={handleSaveOrder}
          editData={editingOrder}
          suppliers={suppliers}
        />
      </div>

      {/* 🟢 Global Print Component */}
      <GlobalStatementPrint
        companyPhone={userPhone}
        reportTitle={activePrintProps.reportTitle}
        clientInfo={activePrintProps.clientInfo}
        metaInfo={activePrintProps.metaInfo}
        columns={activePrintProps.columns}
        rows={activePrintProps.rows}
        summaryRows={activePrintProps.summaryRows}
        showMetaInfo={activePrintProps.showMetaInfo}
        showFooter={false}
      />
    </>
  );
};

export default PurchaseOrderList;