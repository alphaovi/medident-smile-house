import { useState, useEffect } from "react";
import StockTable from "./StockTable";
import GlobalStatementPrint from "../../SharedPages/GlobalStatementPrint/GlobalStatementPrint"; // আপনার প্রজেক্টের সঠিক পাথ দিন
import { useInventoryManagementService } from "../../../services/useInventoryManagementService";
import { AuthService } from "../../../services/auth/auth.service"; // আপনার AuthService-এর সঠিক পাথ দিন
import { toast } from "react-toastify";

const StockManagement = () => {
  const [stockData, setStockData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userPhone, setUserPhone] = useState("");
  const { getAllInventories, updateInventoryPrice } = useInventoryManagementService();

  // 🟢 লগইন করা ইউজারের ফোন নম্বর নেওয়া
  useEffect(() => {
    const currentUser = AuthService.getCurrentUser();
    const storedPhone =
      currentUser?.phone ||
      currentUser?.phoneNumber ||
      currentUser?.mobile ||
      currentUser?.contactNumber ||
      "";

    if (storedPhone) {
      setUserPhone(storedPhone);
    } else {
      // সেশনে ফোন না থাকলে /users/me থেকে নিয়ে আসা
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

  const fetchInventory = async () => {
    try {
      setLoading(true);
      const data = await getAllInventories();
      setStockData(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error fetching inventory:", error);
      toast.error(error?.message || "Failed to load inventory");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, []);

  const handlePriceChange = async (id, newPrice) => {
    if (newPrice === "" || newPrice === null || newPrice === undefined) {
      toast.error("Price cannot be empty");
      return;
    }

    const numericPrice = Number(newPrice);
    if (isNaN(numericPrice) || numericPrice < 0) {
      toast.error("Please enter a valid price");
      return;
    }

    try {
      const targetItem = stockData.find(
        (item) => item._id === id || item.id === id || item.product?._id === id || item.product === id
      );

      const inventoryId = targetItem?._id || targetItem?.id || targetItem?.product?._id || targetItem?.product || id;

      if (inventoryId) {
        await updateInventoryPrice(inventoryId, { avgBuyingPrice: numericPrice });
        toast.success("Average buying price updated successfully!");

        setStockData((prev) =>
          prev.map((item) =>
            (item._id === inventoryId || item.id === inventoryId || item.product?._id === inventoryId || item.product === inventoryId)
              ? { ...item, avgBuyingPrice: numericPrice }
              : item
          )
        );
      } else {
        toast.error("Inventory ID not found for update");
      }
    } catch (error) {
      console.error("Update price error:", error);
      toast.error(error?.message || "Failed to update price in database");
    }
  };

  const calculateCurrentStock = (item) => {
    if (item.currentStock !== undefined && item.currentStock !== null) {
      return Number(item.currentStock) || 0;
    }
    const totalStock = Number(item.totalStock) || 0;
    const purchaseReturn = Number(item.purchaseReturn) || 0;
    const sellReturn = Number(item.sellReturn) || 0;
    const damaged = Number(item.damaged) || 0;
    const lost = Number(item.lost) || 0;
    const freeSample = Number(item.freeSample) || 0;
    const totalSell = Number(item.totalSell) || 0;

    return totalStock - purchaseReturn + sellReturn - totalSell - damaged - lost - freeSample;
  };

  let grandTotalPurchase = 0;
  let grandTotalSelling = 0;
  let totalCurrentQty = 0;

  const printColumns = [
    { key: "sl", label: "SL", align: "center" },
    { key: "productName", label: "Product Info", align: "left" },
    { key: "totalStock", label: "Total", align: "center" },
    { key: "purchaseReturn", label: "P.Ret", align: "center" },
    { key: "sellReturn", label: "S.Ret", align: "center" },
    { key: "damaged", label: "Dmg", align: "center" },
    { key: "lost", label: "Lost", align: "center" },
    { key: "freeSample", label: "Sample", align: "center" },
    { key: "totalSell", label: "Sell", align: "center" },
    { key: "inTransit", label: "Transit", align: "center" },
    { key: "currentStock", label: "Stock", align: "center" },
    { key: "avgBuyingPrice", label: "Avg Buy", align: "right" },
    { key: "totalStockValue", label: "Stock Value", align: "right" },
    { key: "totalSaleValue", label: "Sale Value", align: "right" },
  ];

  const printRows = stockData.map((item, idx) => {
    const currentStock = calculateCurrentStock(item);
    const avgBuyPrice = Number(item.avgBuyingPrice ?? item.averageBuyingPrice) || 0;
    const sellingPrice =
      Number(
        item.sellingPrice ??
          item.product?.sellingPrice ??
          item.product?.price ??
          0
      ) || 0;

    const rowBuyingValue =
      Number(item.totalStockValue) > 0 && currentStock === 0
        ? Number(item.totalStockValue)
        : currentStock * avgBuyPrice;

    const rowSaleValue =
      Number(item.totalSaleValue) > 0 && currentStock === 0
        ? Number(item.totalSaleValue)
        : currentStock * sellingPrice;

    const onTransitVal = Number(item.onTransit ?? item.transitStock ?? item.inTransit) || 0;

    grandTotalPurchase += rowBuyingValue;
    grandTotalSelling += rowSaleValue;
    totalCurrentQty += currentStock;

    return {
      sl: idx + 1,
      productName:
        item.product?.productName ||
        item.product?.name ||
        item.productName ||
        "N/A",
      totalStock: Number(item.totalStock) || 0,
      purchaseReturn: Number(item.purchaseReturn) || 0,
      sellReturn: Number(item.sellReturn) || 0,
      damaged: Number(item.damaged) || 0,
      lost: Number(item.lost) || 0,
      freeSample: Number(item.freeSample) || 0,
      totalSell: Number(item.totalSell) || 0,
      inTransit: onTransitVal,
      currentStock: currentStock,
      avgBuyingPrice: avgBuyPrice.toLocaleString("en-BD", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
      totalStockValue: rowBuyingValue.toLocaleString("en-BD", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
      totalSaleValue: rowSaleValue.toLocaleString("en-BD", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
    };
  });

  const printSummaryRows = [
    {
      label: "Total Items",
      value: `${stockData.length} Products`,
      isBold: false,
    },
    {
      label: "Total Current Stock",
      value: `${totalCurrentQty} Units`,
      isBold: false,
    },
    {
      label: "Grand Total Purchase",
      value: `৳ ${grandTotalPurchase.toLocaleString("en-BD", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
      isBold: true,
    },
    {
      label: "Grand Total Selling",
      value: `৳ ${grandTotalSelling.toLocaleString("en-BD", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
      isBold: true,
    },
  ];

  const handlePrintReport = () => {
    window.print();
  };

  return (
    <>
      <div className="w-full px-2 sm:px-4 lg:px-6 py-6 space-y-6 print:hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-base-100 p-6 rounded-2xl border border-base-300 shadow-sm">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              Store Inventory
            </h1>
            <p className="text-sm text-base-content/70 mt-1">
              Manage and view your current stock inventory from live backend.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={fetchInventory}
              disabled={loading}
              className="btn btn-sm bg-teal-600 hover:bg-teal-700 text-white border-0 shadow-sm disabled:opacity-60"
            >
              {loading ? "Refreshing..." : "Refresh Stock"}
            </button>

            <button
              onClick={handlePrintReport}
              disabled={loading || stockData.length === 0}
              className="btn btn-sm bg-slate-800 hover:bg-slate-900 text-white border-0 shadow-sm disabled:opacity-60"
            >
              Print Report
            </button>
          </div>
        </div>

        <div className="bg-base-100 rounded-2xl border border-base-300 shadow-sm overflow-hidden p-2 sm:p-6 w-full">
          {loading ? (
            <div className="text-center py-12">
              <span className="loading loading-spinner loading-lg text-teal-600"></span>
              <p className="mt-2 text-sm text-base-content/60">
                Loading inventory stock...
              </p>
            </div>
          ) : (
            <StockTable stockData={stockData} onPriceChange={handlePriceChange} />
          )}
        </div>
      </div>

      
      <GlobalStatementPrint
        companyPhone={userPhone}
        reportTitle="STORE INVENTORY STOCK REPORT"
        columns={printColumns}
        rows={printRows}
        summaryRows={printSummaryRows}
        showMetaInfo={false}
        showFooter={false}
      />
    </>
  );
};

export default StockManagement;