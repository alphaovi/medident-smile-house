const OverDueTableRow = ({ item, index }) => {
  const formatDate = (dateStr) => {
    if (!dateStr) return "-";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  };

  return (
    <tr className="hover:bg-slate-50/80 transition-colors border-b border-slate-100 text-sm text-slate-700">
      <td className="py-3.5 px-4 font-medium text-slate-400">{index + 1}</td>
      <td className="py-3.5 px-4 font-medium text-slate-700 whitespace-nowrap">
        {item.customerId}
      </td>
      <td className="py-3.5 px-4 font-semibold text-slate-800">
        {item.customerName}
      </td>
      <td className="py-3.5 px-4 font-medium text-slate-600 whitespace-nowrap">
        {item.invoiceNo}
      </td>
      <td className="py-3.5 px-4 text-slate-500 text-xs font-mono whitespace-nowrap">
        {formatDate(item.deliveryDate)}
      </td>
      <td className="py-3.5 px-4 font-medium text-slate-800 text-right whitespace-nowrap">
        ৳{Number(item.totalAmount || 0).toLocaleString()}
      </td>
      <td className="py-3.5 px-4 font-medium text-emerald-600 text-right whitespace-nowrap">
        ৳{Number(item.paidAmount || 0).toLocaleString()}
      </td>
      <td className="py-3.5 px-4 font-bold text-rose-600 text-right whitespace-nowrap">
        <span className="bg-rose-50 text-rose-700 px-2.5 py-1 rounded-md text-xs border border-rose-100 inline-block">
          ৳{Number(item.dueAmount || 0).toLocaleString()}
        </span>
      </td>
    </tr>
  );
};

export default OverDueTableRow;