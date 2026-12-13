// src/components/sale/SaleRequest.jsx
import { useState, useEffect } from "react";
import { Eye, Edit, Trash2, X, History, Printer } from "lucide-react";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Swal from "sweetalert2";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useSaleOrderServices } from "../../../../services/saleOrderService/useSaleOrderServices";
import EditSale from "../../CreateSale/EditSale";
import GlobalStatementPrint from "../../../SharedPages/GlobalStatementPrint/GlobalStatementPrint";
import { AuthService } from "../../../../services/auth/auth.service";

const SaleRequest = () => {
  const queryClient = useQueryClient();

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedOrderToEdit, setSelectedOrderToEdit] = useState(null);
  const [selectedOrderToView, setSelectedOrderToView] = useState(null);

  // Date filter & Print states
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [userPhone, setUserPhone] = useState("");
  const [printConfig, setPrintConfig] = useState({
    mode: "all", // "all" | "single"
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

  const { data: orders = [], isLoading: loading } = useQuery({
    queryKey: ["saleOrders"],
    queryFn: async () => {
      const res = await useSaleOrderServices.getAllSaleOrders();
      const orderList = Array.isArray(res)
        ? res
        : res?.data || res?.result || [];

      return orderList.map((order) => ({
        ...order,
        status: order.status
          ? order.status.charAt(0).toUpperCase() + order.status.slice(1)
          : "Pending",
      }));
    },
  });

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await useSaleOrderServices.updateOrderStatus(orderId, newStatus);
      queryClient.invalidateQueries(["saleOrders"]);
      toast.success(`Order status updated to ${newStatus}!`);
    } catch (error) {
      toast.error(error.message || "Failed to update status on server.");
    }
  };

  const executeDeleteOrder = async (orderId) => {
    try {
      await useSaleOrderServices.deleteSaleOrder(orderId);
      queryClient.invalidateQueries(["saleOrders"]);
      toast.warn(`Order deleted successfully.`, { autoClose: 2000 });
    } catch (error) {
      toast.error(error.message || "Failed to delete order from server.");
    }
  };

  const handleDeleteOrder = (order) => {
    if (order.status?.toLowerCase() === "delivered") {
      toast.error("Delivered orders cannot be deleted directly! Send back to pending first.");
      return;
    }

    const paidAmt = Number(order.paidAmount) || 0;

    if (paidAmt > 0) {
      Swal.fire({
        title: "Payment Found on Invoice!",
        text: "⚠️ Important Warning: Before proceeding, please check whether any payment has already been recorded against this invoice. If a paid amount exists, manually adjust it in the Accounts section and create the corresponding payment entry. Otherwise, the existing payment history of this invoice will be permanently lost and cannot be recovered.",
        icon: "warning",
        background: "#DC2626",
        color: "#FFFFFF",
        showCancelButton: true,
        confirmButtonColor: "#991B1B",
        cancelButtonColor: "#334155",
        confirmButtonText: "Yes, delete it!",
      }).then(async (result) => {
        if (result.isConfirmed) {
          await executeDeleteOrder(order._id);
        }
      });
      return;
    }

    Swal.fire({
      title: "Are you sure?",
      text: `Do you want to delete this order? Stock will be restored if approved.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, delete it!",
    }).then(async (result) => {
      if (result.isConfirmed) {
        await executeDeleteOrder(order._id);
      }
    });
  };

  const handleOpenViewModal = (currentOrder) => {
    const formattedViewData = {
      rawOrder: currentOrder,
      orderNo: currentOrder._id,
      orderDate: currentOrder.orderDate
        ? new Date(currentOrder.orderDate).toLocaleDateString()
        : "N/A",
      customerState: currentOrder.stateOrRegion || "",
      customerName:
        currentOrder.customer?.customerName ||
        currentOrder.customer?.name ||
        "N/A",
      subtotal: currentOrder.grandTotal || 0,
      paidAmount: currentOrder.paidAmount || 0,
      dueAmount: currentOrder.dueAmount || 0,
      generalDiscountType: currentOrder.generalDiscountType || "",
      generalDiscountValue: currentOrder.generalDiscountValue || 0,
      payments: currentOrder.payments || currentOrder.paymentHistory || [],
      soldItems: Array.isArray(currentOrder.products)
        ? currentOrder.products.map((item) => {
            const unitPrice = item.unitPrice || item.price || 0;
            const quantity = item.quantity || 0;
            const totalPrice = unitPrice * quantity;

            let discVal =
              item.discountValue !== undefined && item.discountValue !== null
                ? Number(item.discountValue)
                : 0;

            let discAmount =
              item.discountAmount !== undefined && item.discountAmount !== null
                ? Number(item.discountAmount)
                : Number(item.discount || 0);

            if (discAmount === 0 && discVal > 0) {
              const dType = item.discountType || "percentage";
              if (dType === "percentage" || dType === "percent" || dType === "%") {
                discAmount = (totalPrice * discVal) / 100;
              } else {
                discAmount = discVal;
              }
            }

            return {
              productName:
                item.product?.name || item.product?.productName || "Product",
              unitPrice: unitPrice,
              orderQty: quantity,
              discountType: item.discountType || "percentage",
              discountValue: discVal,
              discountAmount: discAmount,
              total:
                item.afterDiscount ||
                item.totalPrice ||
                totalPrice - discAmount,
            };
          })
        : [],
    };
    setSelectedOrderToView(formattedViewData);
    setIsViewModalOpen(true);
  };

  const handleOpenEditModal = (currentOrder) => {
    setSelectedOrderToEdit(currentOrder);
    setIsEditModalOpen(true);
  };

  const handleUpdateSuccess = () => {
    setIsEditModalOpen(false);
    setSelectedOrderToEdit(null);
    queryClient.invalidateQueries(["saleOrders"]);
    toast.success("Sell order updated successfully!");
  };

  // Helper for YYYY-MM-DD date extraction
  const getOrderDateStr = (order) => {
    if (!order?.orderDate) return "";
    const d = new Date(order.orderDate);
    if (isNaN(d.getTime())) return "";
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  };

  const isWithinDateRange = (order) => {
    if (!fromDate && !toDate) return true;
    const oDate = getOrderDateStr(order);
    if (!oDate) return false;
    if (fromDate && oDate < fromDate) return false;
    if (toDate && oDate > toDate) return false;
    return true;
  };

  // 🟢 Pending এবং Approved অর্ডারগুলোই Sell Requests এ থাকবে (Delivered হয়ে গেলে Sell Lists-এ যাবে)
  const activeOrders = orders.filter(
    (order) =>
      (order.status?.toLowerCase() === "pending" ||
        order.status?.toLowerCase() === "approved") &&
      isWithinDateRange(order)
  );

  // Trigger Full Report Print
  const handlePrintFullReport = () => {
    setPrintConfig({ mode: "all", singleOrder: null });
    setTimeout(() => {
      window.print();
    }, 300);
  };

  // Trigger Individual Order Print
  const handlePrintSingleOrder = (order) => {
    setIsViewModalOpen(false);
    setPrintConfig({ mode: "single", singleOrder: order });
    setTimeout(() => {
      window.print();
    }, 300);
  };

  // Build Print Props for GlobalStatementPrint
  const buildPrintProps = () => {
    // 1. Individual Sale Order Invoice Print
    if (printConfig.mode === "single" && printConfig.singleOrder) {
      const ord = printConfig.singleOrder;
      const shortOrderId = ord._id ? ord._id.slice(-6).toUpperCase() : "N/A";
      const customerName =
        ord.customer?.customerName || ord.customer?.name || "N/A";
      const customerAddress =
        ord.customer?.address || ord.stateOrRegion || "N/A";
      const customerPhone = ord.customer?.phone || "";
      const customerId = ord.customer?.id || ord.customer?.customId || shortOrderId;
      const orderDateFormatted = ord.orderDate
        ? new Date(ord.orderDate).toLocaleDateString("en-GB")
        : "N/A";

      const singleColumns = [
        { key: "sl", label: "SL", align: "center" },
        { key: "productName", label: "Product Name", align: "left" },
        { key: "qty", label: "Qty", align: "center" },
        { key: "unitPrice", label: "Unit Price", align: "right" },
        { key: "discount", label: "Discount", align: "right" },
        { key: "total", label: "Total", align: "right" },
      ];

      const itemsList = Array.isArray(ord.products) ? ord.products : [];
      let rawProductsSubtotal = 0;

      const singleRows = itemsList.map((item, idx) => {
        const unitPrice = Number(item.unitPrice || item.price || 0);
        const qty = Number(item.quantity || 0);
        const totalPrice = unitPrice * qty;

        let discVal =
          item.discountValue !== undefined && item.discountValue !== null
            ? Number(item.discountValue)
            : 0;

        let discAmount =
          item.discountAmount !== undefined && item.discountAmount !== null
            ? Number(item.discountAmount)
            : Number(item.discount || 0);

        if (discAmount === 0 && discVal > 0) {
          const dType = item.discountType || "percentage";
          if (dType === "percentage" || dType === "percent" || dType === "%") {
            discAmount = (totalPrice * discVal) / 100;
          } else {
            discAmount = discVal;
          }
        }

        const rowTotal = Number(
          item.afterDiscount ?? item.totalPrice ?? totalPrice - discAmount
        );
        rawProductsSubtotal += rowTotal;

        const discountLabel =
          discAmount > 0
            ? `${discVal}${item.discountType === "percentage" ? "%" : "৳"} (-৳${discAmount.toLocaleString()})`
            : "-";

        return {
          sl: idx + 1,
          productName:
            item.product?.name || item.product?.productName || "Product",
          qty,
          unitPrice: `৳${unitPrice.toLocaleString()}`,
          discount: discountLabel,
          total: `৳${rowTotal.toLocaleString()}`,
        };
      });

      const genDiscVal = Number(ord.generalDiscountValue || 0);
      const genDiscAmount =
        genDiscVal > 0
          ? ord.generalDiscountType === "percentage"
            ? (rawProductsSubtotal * genDiscVal) / 100
            : genDiscVal
          : 0;

      const grandTotal = Number(ord.grandTotal || 0);
      const paidAmount = Number(ord.paidAmount || 0);
      const dueAmount = Number(ord.dueAmount || 0);

      const singleSummary = [
        ...(genDiscVal > 0
          ? [
              {
                label: `General Discount (${
                  ord.generalDiscountType === "percentage"
                    ? `${genDiscVal}%`
                    : `৳${genDiscVal}`
                })`,
                value: `- ৳${genDiscAmount.toFixed(2)}`,
              },
            ]
          : []),
        
        
        {
          label: "Due Amount",
          value: `৳${dueAmount.toLocaleString()}`,
          isBold: true,
        },
      ];

      return {
        reportTitle: `SALE ORDER INVOICE (#${shortOrderId})`,
        clientInfo: {
          name: customerName,
          address: customerAddress,
          phone: customerPhone,
          accountId: customerId,
        },
        metaInfo: {
          periodFrom: orderDateFormatted,
          periodTo: orderDateFormatted,
          currency: "Bangladeshi Taka (BDT)",
          statusFilter: (ord.status || "Pending").toUpperCase(),
        },
        columns: singleColumns,
        rows: singleRows,
        summaryRows: singleSummary,
        showMetaInfo: true,
      };
    }

    // 2. Full Sell Requests Report Print (Paid কলাম ও Total Paid বাদ দেওয়া হয়েছে)
    const reportColumns = [
      { key: "sl", label: "SL", align: "center" },
      { key: "orderDate", label: "Order Date", align: "center" },
      { key: "orderId", label: "Order ID", align: "center" },
      { key: "clientInfo", label: "Client Info", align: "left" },
      { key: "status", label: "Status", align: "center" },
      { key: "totalAmount", label: "Total Amount", align: "right" },
      { key: "due", label: "Due", align: "right" },
    ];

    let totalGrandSum = 0;
    let totalDueSum = 0;

    const reportRows = activeOrders.map((order, idx) => {
      const gTotal = Number(order.grandTotal || 0);
      const due = Number(order.dueAmount || 0);

      totalGrandSum += gTotal;
      totalDueSum += due;

      const cName =
        order.customer?.customerName || order.customer?.name || "N/A";
      const region = order.stateOrRegion ? ` (${order.stateOrRegion})` : "";

      return {
        sl: idx + 1,
        orderDate: order.orderDate
          ? new Date(order.orderDate).toLocaleDateString("en-GB")
          : "N/A",
        orderId: order._id ? order._id.slice(-6).toUpperCase() : "N/A",
        clientInfo: `${cName}${region}`,
        status: order.status || "Pending",
        totalAmount: `৳${gTotal.toLocaleString()}`,
        due: `৳${due.toLocaleString()}`,
      };
    });

    const dateRangeLabel =
      fromDate || toDate
        ? ` (${fromDate || "Start"} to ${toDate || "Present"})`
        : "";

    const reportSummary = [
      {
        label: "Total Orders",
        value: `${activeOrders.length} Orders`,
      },
      
      {
        label: "Total Due",
        value: `৳${totalDueSum.toLocaleString()}`,
        isBold: true,
      },
    ];

    return {
      reportTitle: `SELL REQUESTS REPORT${dateRangeLabel}`,
      columns: reportColumns,
      rows: reportRows,
      summaryRows: reportSummary,
      showMetaInfo: false,
    };
  };

  const activePrintProps = buildPrintProps();

  if (loading) {
    return <div className="p-6 text-center">Loading sell requests...</div>;
  }

  return (
    <>
      <div className="p-6 min-h-screen relative print:hidden">
        <ToastContainer position="top-right" autoClose={2000} limit={1} />

        {/* Header + Date Filter + Print Full Report Button */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <h1 className="text-2xl font-bold text-gray-800">Sell Requests</h1>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Date Range Filter */}
            <div className="flex flex-wrap items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-gray-200 shadow-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-gray-600">From:</span>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="input input-bordered input-xs text-xs focus:outline-none focus:border-teal-600"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-gray-600">To:</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="input input-bordered input-xs text-xs focus:outline-none focus:border-teal-600"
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

            {/* Print Full Report Button */}
            <button
              type="button"
              onClick={handlePrintFullReport}
              disabled={activeOrders.length === 0}
              className="btn btn-sm bg-slate-800 hover:bg-slate-900 text-white border-0 shadow-sm gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Printer className="size-4" />
              Print Report
            </button>
          </div>
        </div>

        <div className="overflow-x-auto bg-white border border-gray-200 rounded-xl shadow-sm">
          <table className="table w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-gray-700 border-b text-xs uppercase">
                <th className="p-3">Order Date</th>
                <th className="p-3">Order ID</th>
                <th className="p-3">Client Info</th>
                <th className="p-3 text-right">Total Amount</th>
                <th className="p-3 text-right">Paid</th>
                <th className="p-3 text-right">Due</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y text-sm">
              {activeOrders.length === 0 ? (
                <tr>
                  <td colSpan="8" className="p-8 text-center text-gray-500">
                    No pending/approved orders.
                  </td>
                </tr>
              ) : (
                activeOrders.map((order) => (
                  <tr key={order._id} className="hover:bg-gray-50">
                    <td className="p-3">
                      {new Date(order.orderDate).toLocaleDateString()}
                    </td>
                    <td className="p-3 font-semibold text-blue-600">
                      {order._id.slice(-6).toUpperCase()}
                    </td>
                    <td className="p-3">
                      <div className="font-medium">
                        {order.customer?.customerName ||
                          order.customer?.name ||
                          "N/A"}
                      </div>
                      <div className="text-xs text-gray-500">
                        {order.stateOrRegion}
                      </div>
                    </td>
                    <td className="p-3 text-right font-medium">
                      ৳{order.grandTotal}
                    </td>
                    <td className="p-3 text-right text-emerald-600">
                      ৳{order.paidAmount}
                    </td>
                    <td className="p-3 text-right text-rose-600">
                      ৳{order.dueAmount}
                    </td>
                    <td className="p-3 text-center">
                      <select
                        value={order.status}
                        onChange={(e) =>
                          handleStatusChange(order._id, e.target.value)
                        }
                        className="px-2 py-1 rounded text-xs border bg-amber-50 text-amber-700 cursor-pointer font-semibold"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Approved">Approved</option>
                        <option value="Delivered">Delivered</option>
                      </select>
                    </td>
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleOpenViewModal(order)}
                          className="p-1 hover:bg-gray-100 text-gray-600 rounded cursor-pointer"
                          title="View Order"
                        >
                          <Eye className="size-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEditModal(order)}
                          className="p-1 hover:bg-gray-100 text-blue-600 rounded cursor-pointer"
                          title="Edit Order"
                        >
                          <Edit className="size-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteOrder(order)}
                          className="p-1 hover:bg-gray-100 text-rose-600 rounded cursor-pointer"
                          title="Delete Order"
                        >
                          <Trash2 className="size-4" />
                        </button>
                        {/* Individual Print Button */}
                        <button
                          type="button"
                          onClick={() => handlePrintSingleOrder(order)}
                          className="p-1 hover:bg-slate-100 text-slate-800 rounded cursor-pointer"
                          title="Print Order"
                        >
                          <Printer className="size-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* VIEW MODAL */}
        {isViewModalOpen && selectedOrderToView && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto">
            <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl relative max-h-[90vh] overflow-y-auto p-6 space-y-4">
              <div className="absolute top-4 right-4 flex items-center gap-2">
                {selectedOrderToView.rawOrder && (
                  <button
                    type="button"
                    onClick={() =>
                      handlePrintSingleOrder(selectedOrderToView.rawOrder)
                    }
                    className="btn btn-xs bg-slate-800 hover:bg-slate-900 text-white border-0 gap-1 cursor-pointer"
                  >
                    <Printer className="size-3.5" /> Print
                  </button>
                )}
                <button
                  onClick={() => setIsViewModalOpen(false)}
                  className="p-2 rounded-full hover:bg-gray-100 text-gray-500 cursor-pointer"
                >
                  <X className="size-5" />
                </button>
              </div>

              <h2 className="text-xl font-bold text-gray-800">
                View Sale Order:{" "}
                <span className="text-blue-600">
                  {selectedOrderToView.orderNo.slice(-6).toUpperCase()}
                </span>
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 border rounded-xl text-xs">
                <div>
                  <span className="font-semibold text-gray-500 block">
                    State / Region
                  </span>
                  <span className="font-medium text-gray-800">
                    {selectedOrderToView.customerState || "N/A"}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-gray-500 block">
                    Customer Name
                  </span>
                  <span className="font-medium text-gray-800">
                    {selectedOrderToView.customerName}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-gray-500 block">
                    Order Date
                  </span>
                  <span className="font-medium text-gray-800">
                    {selectedOrderToView.orderDate}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold text-gray-700 uppercase mb-2">
                  Products Ordered & Detailed Discounts
                </h3>
                <div className="border rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-100 uppercase">
                      <tr>
                        <th className="p-2.5">Product</th>
                        <th className="p-2.5 text-center">Qty</th>
                        <th className="p-2.5 text-right">Unit Price</th>
                        <th className="p-2.5 text-right">Discount Details</th>
                        <th className="p-2.5 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {selectedOrderToView.soldItems.map((item, idx) => (
                        <tr key={idx}>
                          <td className="p-2.5 font-medium">
                            {item.productName}
                          </td>
                          <td className="p-2.5 text-center">{item.orderQty}</td>
                          <td className="p-2.5 text-right">৳{item.unitPrice}</td>
                          <td className="p-2.5 text-right text-orange-600 font-medium">
                            {item.discountAmount > 0 ? (
                              <span>
                                {item.discountValue}
                                {item.discountType === "percentage" ? "%" : "৳"} (-৳{item.discountAmount})
                              </span>
                            ) : (
                              "৳0"
                            )}
                          </td>
                          <td className="p-2.5 text-right font-semibold text-emerald-600">
                            ৳{item.total}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-gray-50 border rounded-xl p-4">
                <h4 className="font-bold text-xs uppercase tracking-wide text-gray-700 flex items-center gap-1.5 mb-2">
                  <History className="size-4 text-teal-600" /> Payment History
                </h4>
                <div className="space-y-1.5 max-h-32 overflow-y-auto text-xs">
                  {selectedOrderToView.payments.length === 0 ? (
                    <div className="text-gray-400 text-center py-2">
                      No payment history recorded.
                    </div>
                  ) : (
                    selectedOrderToView.payments.map((pay, i) => (
                      <div
                        key={i}
                        className="flex justify-between items-center text-gray-700 bg-white border border-gray-200 px-3 py-1.5 rounded-lg"
                      >
                        <span className="font-medium">
                          {pay.date
                            ? new Date(pay.date).toLocaleDateString()
                            : "N/A"}
                        </span>
                        <span className="font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                          ৳{pay.amount}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="flex justify-end">
                <div className="w-full md:w-80 bg-gray-50 border rounded-xl p-3 space-y-1.5 text-xs">
                  {selectedOrderToView.generalDiscountValue > 0 && (
                    <div className="flex justify-between text-teal-700 font-medium border-b border-dashed pb-1">
                      <span>
                        General Discount (
                        {selectedOrderToView.generalDiscountType === "percentage"
                          ? `${selectedOrderToView.generalDiscountValue}%`
                          : `৳${selectedOrderToView.generalDiscountValue}`}
                        ):
                      </span>
                      <span>
                        -{" "}
                        {selectedOrderToView.generalDiscountType === "percentage"
                          ? (
                              (selectedOrderToView.soldItems.reduce(
                                (acc, i) => acc + i.total,
                                0,
                              ) *
                                selectedOrderToView.generalDiscountValue) /
                              100
                            ).toFixed(2)
                          : selectedOrderToView.generalDiscountValue}
                      </span>
                    </div>
                  )}
                  
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>Paid:</span>
                    <span>৳{selectedOrderToView.paidAmount}</span>
                  </div>
                  <div className="flex justify-between text-rose-600 font-medium">
                    <span>Due:</span>
                    <span>৳{selectedOrderToView.dueAmount}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* EDIT MODAL */}
        {isEditModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-0 md:p-4 overflow-y-auto">
            <div className="bg-white w-full h-full md:w-[98vw] md:h-[96vh] rounded-none md:rounded-2xl shadow-2xl relative overflow-y-auto p-4 md:p-6">
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="absolute top-4 right-4 p-2 text-gray-500 hover:bg-gray-100 rounded-full cursor-pointer z-10"
              >
                <X className="size-6" />
              </button>
              <EditSale
                editData={selectedOrderToEdit}
                onUpdateSuccess={handleUpdateSuccess}
              />
            </div>
          </div>
        )}
      </div>

      {/* Global Print Component */}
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

export default SaleRequest;
