import {
  inputGroupStyle,
  inputStyle,
  labelStyle,
} from "../../../../utils/expenseFormStyle";

const PaidFromSelect = ({
  banks = [],
  selectedBank,
  onSelectBank,
  isDisabled = false,
}) => {
  const selectedBankObj = banks.find(
    (b) => String(b._id || b.id) === String(selectedBank)
  );

  return (
    <div style={inputGroupStyle}>
      <label style={labelStyle}>Paid From</label>
      <select
        value={selectedBank}
        onChange={(e) => onSelectBank(e.target.value)}
        disabled={isDisabled}
        required
        style={{
          ...inputStyle,
          backgroundColor: isDisabled ? "#f1f5f9" : "#ffffff",
          cursor: isDisabled ? "not-allowed" : "pointer",
        }}
      >
        <option value="">
          {isDisabled
            ? "Select Paid By User First"
            : banks.length === 0
            ? "-- No Bank Account Found for This User --"
            : "-- Select Payment Source --"}
        </option>
        {banks.map((bank) => {
          const id = bank._id || bank.id;
          const balance = Number(bank.currentBalance ?? 0).toLocaleString();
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

      {/* সিলেক্টেড ব্যাংক অ্যাকাউন্টের ফুল ডিটেইলস কার্ড */}
      {selectedBankObj && (
        <div
          style={{
            marginTop: "10px",
            padding: "12px 14px",
            borderRadius: "8px",
            backgroundColor: "#f8fafc",
            border: "1px solid #cbd5e1",
            fontSize: "13px",
            color: "#334155",
            lineHeight: "1.6",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderBottom: "1px solid #e2e8f0",
              paddingBottom: "6px",
              marginBottom: "6px",
            }}
          >
            <strong style={{ color: "#1e293b", fontSize: "14px" }}>
              {selectedBankObj.bankName}
            </strong>
            <span
              style={{
                backgroundColor: "#eef2ff",
                color: "#4f46e5",
                padding: "2px 8px",
                borderRadius: "12px",
                fontWeight: "600",
                fontSize: "12px",
              }}
            >
              Balance: ৳
              {Number(selectedBankObj.currentBalance ?? 0).toLocaleString()}
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "4px 12px",
            }}
          >
            <div>
              <span style={{ color: "#64748b" }}>A/C Name:</span>{" "}
              <strong>{selectedBankObj.accountName || "N/A"}</strong>
            </div>
            <div>
              <span style={{ color: "#64748b" }}>A/C No:</span>{" "}
              <strong>{selectedBankObj.accountNo || "Cash / N/A"}</strong>
            </div>
            {selectedBankObj.branch && (
              <div>
                <span style={{ color: "#64748b" }}>Branch:</span>{" "}
                <strong>{selectedBankObj.branch}</strong>
              </div>
            )}
            {(selectedBankObj.user?.name || selectedBankObj.userName) && (
              <div>
                <span style={{ color: "#64748b" }}>Holder:</span>{" "}
                <strong>
                  {selectedBankObj.user?.name || selectedBankObj.userName}
                </strong>
              </div>
            )}
          </div>

          {selectedBankObj.details && (
            <div style={{ marginTop: "4px", color: "#475569" }}>
              <span style={{ color: "#64748b" }}>Details:</span>{" "}
              {selectedBankObj.details}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PaidFromSelect;