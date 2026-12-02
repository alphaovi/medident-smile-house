import {
  inputGroupStyle,
  inputStyle,
  labelStyle,
} from "../../../../utils/expenseFormStyle";

export const extractEntityId = (val) => {
  if (!val) return "";
  if (typeof val === "string") return val;
  return String(val._id || val.id || val.userId || "");
};

const PaidBySelect = ({
  isAdmin,
  users = [],
  currentUser,
  selectedUserId,
  onSelectUser,
}) => {
  if (!isAdmin) {
    const displayName = currentUser?.name || currentUser?.userName || "User";
    const displayEmail = currentUser?.email ? ` (${currentUser.email})` : "";

    return (
      <div style={inputGroupStyle}>
        <label style={labelStyle}>Paid By</label>
        <input
          type="text"
          value={`${displayName}${displayEmail}`}
          disabled
          readOnly
          style={{
            ...inputStyle,
            backgroundColor: "#f1f5f9",
            color: "#475569",
            cursor: "not-allowed",
            fontWeight: "500",
          }}
        />
      </div>
    );
  }

  return (
    <div style={inputGroupStyle}>
      <label style={labelStyle}>Paid By (Select User)</label>
      <select
        value={selectedUserId}
        onChange={(e) => onSelectUser(e.target.value)}
        required
        style={inputStyle}
      >
        <option value="">-- Select User --</option>
        {users.map((u) => {
          const id = extractEntityId(u);
          const name = u.name || u.userName || "Unnamed User";
          const email = u.email ? ` (${u.email})` : "";
          const isMe =
            id && id === extractEntityId(currentUser) ? " - [You]" : "";
          return (
            <option key={id} value={id}>
              {name}
              {email}
              {isMe}
            </option>
          );
        })}
      </select>
    </div>
  );
};

export default PaidBySelect;