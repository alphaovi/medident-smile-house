// src/components/sale/SellLists.jsx
import { useEffect, useState } from "react";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { Printer, X } from "lucide-react";
import SingleSellList from "./SingleSellList";
import CreateSale from "../CreateSale/CreateSale";
import GlobalStatementPrint from "../../SharedPages/GlobalStatementPrint/GlobalStatementPrint";
import { updateOrderStatus, fetchSaleOrders } from "../../../services/saleOrderService/useSaleOrderServices";
import { AuthService } from "../../../services/auth/auth.service";

const SellLists = () => {
    const [sellListDatas, setSellListDatas] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showCreateModal, setShowCreateModal] = useState(false);

    // Date filter & Print states
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");
    const [userPhone, setUserPhone] = useState(""); 0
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

    useEffect(() => {
        fetchDeliveredOrders();
    }, []);

    const fetchDeliveredOrders = async () => {
        try {
            setLoading(true);
            const res = typeof fetchSaleOrders === 'function' ? await fetchSaleOrders() : [];
            const orderList = Array.isArray(res) ? res : (res?.data || res?.result || []);
            
            const formattedData = orderList.map((order) => ({
                ...order,
                orderNo: order.id || order._id?.slice(-6).toUpperCase(),
                realId: order._id,
                customerName: order.customer?.name || order.customer?.customerName || "N/A",
                customerState: order.customer?.state || order.stateOrRegion || "N/A",
                customerOffice: order.customer?.address || order.customer?.office || "",
                customerPhone: order.customer?.phone || "",
                customerId: order.customer?.id || order.customer?.customId || "",
                subtotal: order.grandTotal || 0,
                paidAmount: order.paidAmount || 0,
                dueAmount: order.dueAmount || 0,
                generalDiscountType: order.generalDiscountType || "percentage",
                generalDiscountValue: order.generalDiscountValue || 0,
                payments: order.payments || order.paymentHistory || [],
                status: order.status ? order.status.charAt(0).toUpperCase() + order.status.slice(1) : "Pending",
                products: Array.isArray(order.products) ? order.products.map(p => ({
                    productName: p.product?.name || p.product?.productName || "Product",
                    orderQuantity: p.quantity || 1,
                    unitPrice: p.unitPrice || p.price || 0,
                    discountType: p.discountType || "percentage",
                    discountValue: p.discountValue || 0,
                    discountAmount: p.discountAmount || 0,
                    total: p.afterDiscount || p.totalPrice || 0
                })) : []
            }));

            // 🟢 শুধুমাত্র Delivered অর্ডারগুলো All Sell Lists এ দেখাবে
            const deliveredOnly = formattedData.filter(
                (order) => order.status?.toLowerCase() === "delivered"
            );

            setSellListDatas(deliveredOnly);
        } catch (error) {
            console.error("Error loading sell list:", error);
            toast.error("Failed to load sell list data!");
        } finally {
            setLoading(false);
        }
    };

    const handleSendBackOrder = async (realId, newStatus = "pending") => {
        try {
            await updateOrderStatus(realId, newStatus);

            // Send Back করার পর লিস্ট থেকে এটি রিমুভ হয়ে যাবে কারণ এটি আর delivered নেই
            setSellListDatas((prevOrders) =>
                prevOrders.filter((order) => order.realId !== realId)
            );
            toast.success(`Order has been sent back to Pending successfully!`);
        } catch (error) {
            console.error("Failed to update status:", error);
            toast.error(error.message || "Failed to send back order status.");
        }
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

    const filteredSellListDatas = sellListDatas.filter((order) => {
        if (!fromDate && !toDate) return true;
        const oDate = getOrderDateStr(order);
        if (!oDate) return false;
        if (fromDate && oDate < fromDate) return false;
        if (toDate && oDate > toDate) return false;
        return true;
    });

    // Trigger Full Report Print
    const handlePrintFullReport = () => {
        setPrintConfig({ mode: "all", singleOrder: null });
        setTimeout(() => {
            window.print();
        }, 300);
    };

    // Trigger Individual Order Print
    const handlePrintSingleOrder = (order) => {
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
            const orderDateFormatted = ord.orderDate
                ? new Date(ord.orderDate).toLocaleDateString("en-GB")
                : "N/A";
            const addressCombined = [ord.customerOffice, ord.customerState]
                .filter((val) => val && val !== "N/A")
                .join(", ") || "N/A";

            const singleColumns = [
                { key: "sl", label: "SL", align: "center" },
                { key: "productName", label: "Product Name", align: "left" },
                { key: "qty", label: "Qty", align: "center" },
                { key: "unitPrice", label: "Unit Price", align: "right" },
                { key: "discount", label: "Discount", align: "right" },
                { key: "total", label: "Total", align: "right" },
            ];

            const itemsList = Array.isArray(ord.products) ? ord.products : [];
            const itemsSubtotal = itemsList.reduce(
                (acc, item) => acc + (Number(item.total) || 0),
                0
            );

            const singleRows = itemsList.map((item, idx) => {
                const unitPrice = Number(item.unitPrice || 0);
                const qty = Number(item.orderQuantity || 0);
                const discVal = item.discountValue !== undefined ? Number(item.discountValue) : 0;
                const discAmount = item.discountAmount !== undefined ? Number(item.discountAmount) : 0;

                const discountLabel =
                    discAmount > 0
                        ? `${discVal}${item.discountType === "fixed" ? "৳" : "%"} (-৳${discAmount.toLocaleString()})`
                        : "-";

                return {
                    sl: idx + 1,
                    productName: item.productName || "Product",
                    qty,
                    unitPrice: `৳${unitPrice.toLocaleString()}`,
                    discount: discountLabel,
                    total: `৳${(Number(item.total) || 0).toLocaleString()}`,
                };
            });

            let generalDiscountAmount = 0;
            const genDiscVal = Number(ord.generalDiscountValue) || 0;
            const genDiscType = ord.generalDiscountType || "percentage";

            if (genDiscVal > 0) {
                if (genDiscType === "percentage" || genDiscType === "percent" || genDiscType === "%") {
                    generalDiscountAmount = (itemsSubtotal * genDiscVal) / 100;
                } else {
                    generalDiscountAmount = genDiscVal;
                }
            }

            const calculatedGrandTotal = Math.max(0, itemsSubtotal - generalDiscountAmount);
            const grandTotal = Number(ord.subtotal || calculatedGrandTotal);
            const paidAmount = Number(ord.paidAmount || 0);
            const dueAmount = Number(ord.dueAmount || 0);

            const singleSummary = [
                ...(genDiscVal > 0
                    ? [
                          {
                              label: `General Discount (${
                                  genDiscType === "percentage" || genDiscType === "percent" || genDiscType === "%"
                                      ? `${genDiscVal}%`
                                      : `৳${genDiscVal}`
                              })`,
                              value: `- ৳${generalDiscountAmount.toFixed(2)}`,
                          },
                      ]
                    : []),
                {
                    label: "Grand Total",
                    value: `৳${grandTotal.toLocaleString()}`,
                    isBold: true,
                },
                {
                    label: "Paid Amount",
                    value: `৳${paidAmount.toLocaleString()}`,
                },
                {
                    label: "Due Amount",
                    value: `৳${dueAmount.toLocaleString()}`,
                    isBold: true,
                },
            ];

            return {
                reportTitle: `SALE ORDER INVOICE (#${ord.orderNo || "N/A"})`,
                clientInfo: {
                    name: ord.customerName || "N/A",
                    address: addressCombined,
                    phone: ord.customerPhone || "",
                    accountId: ord.customerId || ord.orderNo || "",
                },
                metaInfo: {
                    periodFrom: orderDateFormatted,
                    periodTo: orderDateFormatted,
                    currency: "Bangladeshi Taka (BDT)",
                    statusFilter: (ord.status || "Delivered").toUpperCase(),
                },
                columns: singleColumns,
                rows: singleRows,
                summaryRows: singleSummary,
                showMetaInfo: true,
            };
        }

        // 2. Full Delivered Sell Lists Report Print
        const reportColumns = [
            { key: "sl", label: "SL", align: "center" },
            { key: "date", label: "Date", align: "center" },
            { key: "orderNo", label: "Order No", align: "center" },
            { key: "clientInfo", label: "Client Info", align: "left" },
            { key: "product", label: "Product", align: "left" },
            { key: "totalAmount", label: "Total Amount", align: "right" },
            { key: "paid", label: "Paid", align: "right" },
            { key: "due", label: "Due", align: "right" },
        ];

        let totalGrandSum = 0;
        let totalPaidSum = 0;
        let totalDueSum = 0;

        const reportRows = filteredSellListDatas.map((order, idx) => {
            const gTotal = Number(order.subtotal || 0);
            const paid = Number(order.paidAmount || 0);
            const due = Number(order.dueAmount || 0);

            totalGrandSum += gTotal;
            totalPaidSum += paid;
            totalDueSum += due;

            const firstProd = order.products?.[0]?.productName || "N/A";
            const extraCount = (order.products?.length || 0) - 1;
            const prodSummary = extraCount > 0 ? `${firstProd} (+${extraCount} more)` : firstProd;

            const locationText = [order.customerOffice, order.customerState]
                .filter((val) => val && val !== "N/A")
                .join(", ");

            return {
                sl: idx + 1,
                date: order.orderDate
                    ? new Date(order.orderDate).toLocaleDateString("en-GB")
                    : "N/A",
                orderNo: order.orderNo || "N/A",
                clientInfo: locationText ? `${order.customerName} (${locationText})` : order.customerName,
                product: prodSummary,
                totalAmount: `৳${gTotal.toLocaleString()}`,
                paid: `৳${paid.toLocaleString()}`,
                due: `৳${due.toLocaleString()}`,
            };
        });

        const dateRangeLabel =
            fromDate || toDate
                ? ` (${fromDate || "Start"} to ${toDate || "Present"})`
                : "";

        const reportSummary = [
            {
                label: "Total Delivered Orders",
                value: `${filteredSellListDatas.length} Orders`,
            },
            {
                label: "Grand Total Amount",
                value: `৳${totalGrandSum.toLocaleString()}`,
                isBold: true,
            },
            {
                label: "Total Paid",
                value: `৳${totalPaidSum.toLocaleString()}`,
            },
            {
                label: "Total Due",
                value: `৳${totalDueSum.toLocaleString()}`,
                isBold: true,
            },
        ];

        return {
            reportTitle: `DELIVERED SELL LIST REPORT${dateRangeLabel}`,
            columns: reportColumns,
            rows: reportRows,
            summaryRows: reportSummary,
            showMetaInfo: false,
        };
    };

    const activePrintProps = buildPrintProps();

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-screen bg-gray-50">
                <p className="text-gray-600 font-medium text-lg">Loading sell lists...</p>
            </div>
        );
    }

    return (
        <>
            <div className="p-6 min-h-screen bg-gray-50 relative print:hidden">
                <ToastContainer position="top-right" autoClose={2000} limit={1} />
                
                <div className="max-w-7xl mx-auto">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-800">All Sell Lists</h1>
                            <p className="text-sm text-gray-500">Manage and view all delivered sell orders in a clean table format.</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            {/* Date Range Filter */}
                            {!showCreateModal && (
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
                            )}

                            {/* Print Full Report Button */}
                            {!showCreateModal && (
                                <button
                                    type="button"
                                    onClick={handlePrintFullReport}
                                    disabled={filteredSellListDatas.length === 0}
                                    className="btn btn-sm bg-slate-800 hover:bg-slate-900 text-white border-0 shadow-sm gap-1.5 cursor-pointer disabled:opacity-50"
                                >
                                    <Printer className="size-4" />
                                    Print Report
                                </button>
                            )}

                            <button
                                onClick={() => setShowCreateModal(!showCreateModal)}
                                className="btn btn-sm bg-teal-600 hover:bg-teal-700 text-white text-xs border-0"
                            >
                                {showCreateModal ? "View Sell Lists" : "+ Create Sale Order"}
                            </button>
                        </div>
                    </div>

                    {showCreateModal ? (
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
                            <CreateSale onSuccess={() => {
                                setShowCreateModal(false);
                                fetchDeliveredOrders(); 
                            }} />
                        </div>
                    ) : (
                        <div className="overflow-x-auto bg-white border border-gray-200 rounded-xl shadow-sm">
                            <table className="table w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-gray-100 text-gray-700 border-b border-gray-200 text-xs uppercase tracking-wider">
                                        <th className="p-3">Date</th>
                                        <th className="p-3">Order No</th>
                                        <th className="p-3">Client Info</th>
                                        <th className="p-3">Product</th>
                                        <th className="p-3 text-right">Total Amount</th>
                                        <th className="p-3 text-right">Paid</th>
                                        <th className="p-3 text-right">Due</th>
                                        <th className="p-3 text-center">Status</th>
                                        <th className="p-3 text-center">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 text-sm">
                                    {filteredSellListDatas.length === 0 ? (
                                        <tr>
                                            <td colSpan="9" className="p-12 text-center text-gray-500 font-medium">
                                                No delivered orders found.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredSellListDatas.map((order, index) => {
                                            const rowKey = order.realId || index;
                                            return (
                                                <SingleSellList
                                                    key={rowKey} 
                                                    order={order} 
                                                    onSendBack={handleSendBackOrder}
                                                    onPrintOrder={handlePrintSingleOrder}
                                                />
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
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

export default SellLists;