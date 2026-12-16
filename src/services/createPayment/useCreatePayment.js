import { useState } from "react";
import { toast } from "react-toastify";
import { useSaleOrderServices } from "../saleOrderService/useSaleOrderServices";
import { useAuth } from "../../Contexts/AuthContext";
import { getStoredUser } from "../auth/api";
import { usePaymentData } from "./usePaymentData";
import { usePaymentSelection } from "./usePaymentSelection";
import { processPaymentSubmission } from "./paymentSubmit.service";

export const useCreatePayment = () => {
  const { user } = useAuth();
  const currentUser = user || getStoredUser();

  const data = usePaymentData(currentUser);
  const selection = usePaymentSelection(data.allOrders);

  const [note, setNote] = useState("");
  const [receiptFile, setReceiptFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [updatingDiscount, setUpdatingDiscount] = useState(false);

  const handleApplyDiscount = async (discountAmount) => {
    if (selection.selectedCases.length !== 1) {
      toast.error("Please select exactly one order to apply discount.");
      return false;
    }

    const targetOrderId = selection.selectedCases[0];
    const amount = Number(discountAmount);

    if (!amount || amount <= 0) {
      toast.error("Please enter a valid discount amount.");
      return false;
    }

    try {
      setUpdatingDiscount(true);

      const response = await useSaleOrderServices.addCustomerRequestedDiscount(
        targetOrderId,
        amount
      );

      const updatedOrder = response?.data;
      const newDue =
        updatedOrder?.dueAmount !== undefined
          ? Number(updatedOrder.dueAmount)
          : Math.max(0, Number(selection.maxPayableAmount) - amount);

      // 1. Table-er cases state instant update
      selection.setCases((prevCases) =>
        prevCases.map((item) =>
          String(item.id) === String(targetOrderId)
            ? {
                ...item,
                dueAmount: newDue,
                status: updatedOrder?.status || item.status,
              }
            : item
        )
      );

      // 2. Main allOrders cache update
      if (updatedOrder) {
        data.setAllOrders((prevOrders) =>
          prevOrders.map((ord) =>
            String(ord._id) === String(targetOrderId) ? updatedOrder : ord
          )
        );
      }

      // 3. Total Paying amount instant update
      selection.setTotalAmount(newDue);

      toast.success("Discount applied and due amount updated successfully!");
      return true;
    } catch (error) {
      toast.error(error.message || "Failed to apply discount!");
      return false;
    } finally {
      setUpdatingDiscount(false);
    }
  };

  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      const ok = await processPaymentSubmission({
        ...selection,
        ...data,
        note,
        receiptFile,
      });
      if (!ok) return;

      setNote("");
      setReceiptFile(null);
      const refreshed = await useSaleOrderServices.getAllSaleOrders();
      const ordersArr = Array.isArray(refreshed) ? refreshed : [];
      data.setAllOrders(ordersArr);
      selection.loadCustomerOrders(selection.selectedCustomerId, ordersArr);
    } catch (error) {
      toast.error(error.message || "Failed to record payment!");
    } finally {
      setSubmitting(false);
    }
  };

  return {
    ...data,
    ...selection,
    note,
    setNote,
    receiptFile,
    setReceiptFile,
    submitting,
    updatingDiscount,
    handleApplyDiscount,
    handleSubmit,
  };
};