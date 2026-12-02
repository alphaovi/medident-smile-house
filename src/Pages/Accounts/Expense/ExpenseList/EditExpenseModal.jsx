import { useMemo, useState } from "react";

const getId = (val) => {
  if (!val) return "";
  if (typeof val === "string") return val;
  return String(val._id || val.id || val.userId || "");
};

const EditExpenseModal = ({ expense, allBanks = [], onClose, onSave }) => {
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    date: expense.formattedDate || new Date().toISOString().split("T")[0],
    amount: expense.amount || "",
    paidFrom: expense.paidFromId || "",
    notes: expense.notes || "",
  });

  // ওই এক্সপেন্সের Paid By ইউজারের ব্যাংক অ্যাকাউন্টগুলো ফিল্টার করা
  const userBanks = useMemo(() => {
    const targetUserId = String(expense.paidById || "");
    const targetEmail = (expense.paidByEmail || "").toLowerCase();

    const filtered = allBanks.filter((bank) => {
      if (bank.isActive === false) return false;
      const bankUserId = getId(bank.user) || getId(bank.userId);
      const bankEmail = (
        bank.user?.email ||
        bank.userEmail ||
        ""
      ).toLowerCase();

      return (
        (targetUserId && bankUserId === targetUserId) ||
        (targetEmail && bankEmail && bankEmail === targetEmail)
      );
    });

    // যদি বর্তমান সিলেক্টেড ব্যাংক অ্যাকাউন্ট কোনো কারণে ফিল্টারে না থাকে তবে সেটিও রাখুন
    if (
      formData.paidFrom &&
      !filtered.some((b) => getId(b) === String(formData.paidFrom))
    ) {
      const currentBankObj =
        typeof expense.paidFrom === "object" && expense.paidFrom !== null
          ? expense.paidFrom
          : null;
      if (currentBankObj) {
        return [currentBankObj, ...filtered];
      }
    }

    return filtered;
  }, [allBanks, expense, formData.paidFrom]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numericAmount = Number(formData.amount);
    if (!numericAmount || numericAmount <= 0) return;

    setSubmitting(true);
    try {
      await onSave(expense._id, {
        date: formData.date
          ? new Date(formData.date).toISOString()
          : undefined,
        amount: numericAmount,
        paidFrom: formData.paidFrom,
        notes: formData.notes.trim(),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border">
        <div className="flex justify-between items-center border-b pb-3 mb-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-800">
              Edit Expense ({expense.displayId})
            </h2>
            <p className="text-[11px] text-slate-500">
              Paid By: <strong>{expense.paidByName}</strong> • Status:{" "}
              <strong>{expense.uiStatus}</strong>
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 font-bold text-xl cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Date
            </label>
            <input
              type="date"
              value={formData.date}
              onChange={(e) =>
                setFormData({ ...formData, date: e.target.value })
              }
              className="w-full border p-2.5 rounded-xl text-xs font-semibold outline-none focus:ring-2 focus:ring-indigo-500/20"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Amount (৳)
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={formData.amount}
              onChange={(e) =>
                setFormData({ ...formData, amount: e.target.value })
              }
              className="w-full border p-2.5 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500/20"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Paid From (Bank / Cash Account)
            </label>
            <select
              value={formData.paidFrom}
              onChange={(e) =>
                setFormData({ ...formData, paidFrom: e.target.value })
              }
              className="w-full border p-2.5 rounded-xl text-xs font-semibold outline-none focus:ring-2 focus:ring-indigo-500/20 bg-white"
              required
            >
              <option value="">-- Select Payment Source --</option>
              {userBanks.map((bank) => {
                const id = getId(bank);
                const balance = Number(
                  bank.currentBalance ?? 0
                ).toLocaleString();
                const label =
                  bank.bankName?.toLowerCase() === "cash"
                    ? `${bank.bankName} (${bank.accountName}) - ৳${balance}`
                    : `${bank.bankName} - ${bank.accountName}${
                        bank.accountNo ? ` (${bank.accountNo})` : ""
                      } - ৳${balance}`;

                return (
                  <option key={id} value={id}>
                    {label}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Note
            </label>
            <textarea
              rows="3"
              value={formData.notes}
              onChange={(e) =>
                setFormData({ ...formData, notes: e.target.value })
              }
              className="w-full border p-2.5 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer shadow-sm"
            >
              {submitting ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditExpenseModal;