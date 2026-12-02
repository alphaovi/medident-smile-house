import {
  inputGroupStyle,
  inputStyle,
  labelStyle,
} from "../../../../utils/expenseFormStyle";

const GroupSelect = ({ options = [], selectedGroup, onSelectGroup }) => (
  <div style={inputGroupStyle}>
    <label style={labelStyle}>Expense Group (Parent)</label>
    <select
      value={selectedGroup}
      onChange={(e) => onSelectGroup(e.target.value)}
      required
      style={inputStyle}
    >
      <option value="">-- Select Group --</option>
      {options.map((group) => {
        const id = group._id || group.id;
        return (
          <option key={id} value={id}>
            {group.expenseGroupName}
          </option>
        );
      })}
    </select>
  </div>
);

export default GroupSelect;