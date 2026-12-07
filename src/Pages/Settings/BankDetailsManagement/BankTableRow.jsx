const BankTableRow = ({
  bank,
  index,
  isAdmin,
  onViewHistory,
  onEdit,
  onDelete,
  isDeleting,
}) => {
  const isActive = bank.isActive !== false;
  const balance = Number(bank.currentBalance ?? bank.balance ?? 0);

  return (
    <tr className="hover:bg-sky-50/40 transition-colors">
      <td className="py-3.5 px-4 text-slate-500 font-medium">{index + 1}</td>
      {isAdmin && (
        <td className="py-3.5 px-4">
          <div className="font-semibold text-slate-800 text-xs">
            {bank.user?.name || "Unknown User"}
          </div>
          <div className="text-[11px] text-slate-400">{bank.user?.email || ""}</div>
        </td>
      )}
      <td className="py-3.5 px-4 font-bold text-slate-800">{bank.bankName}</td>
      <td className="py-3.5 px-4 text-slate-700 font-medium">{bank.accountName}</td>
      <td className="py-3.5 px-4 font-mono text-slate-800 bg-slate-50/60">
        {bank.accountNo || <span className="text-slate-400">—</span>}
      </td>
      <td className="py-3.5 px-4 text-slate-600">
        {bank.branch || <span className="text-slate-400">—</span>}
      </td>
      <td className="py-3.5 px-4 text-slate-500 max-w-[220px] truncate" title={bank.details}>
        {bank.details || <span className="text-slate-400">—</span>}
      </td>
      <td className="py-3.5 px-4 text-right font-bold whitespace-nowrap">
        <span className={balance < 0 ? "text-rose-600" : "text-emerald-600"}>
          ৳ {balance.toLocaleString("en-BD", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </span>
      </td>
      <td className="py-3.5 px-4 text-center">
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
            isActive ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"
          }`}
        >
          {isActive ? "Active" : "Inactive"}
        </span>
      </td>
      <td className="py-3.5 px-4 text-right whitespace-nowrap">
        <div className="inline-flex items-center gap-2">
          <button
            type="button"
            onClick={() => onViewHistory(bank)}
            title="Transaction History"
            aria-label="Transaction History"
            className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
              <path d="M12 7v5l4 2" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => onEdit(bank)}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200 transition cursor-pointer"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => onDelete(bank)}
            disabled={isDeleting}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 disabled:opacity-50 border border-rose-200 transition cursor-pointer"
          >
            {isDeleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </td>
    </tr>
  );
};

export default BankTableRow;