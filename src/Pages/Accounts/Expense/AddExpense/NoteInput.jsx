import {
  inputGroupStyle,
  inputStyle,
  labelStyle,
} from "../../../../utils/expenseFormStyle";

const NoteInput = ({ value, onChange }) => (
  <div style={inputGroupStyle}>
    <label style={labelStyle}>Notes</label>
    <textarea
      placeholder="Enter expense details or reference..."
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows="1"
      style={{ ...inputStyle, resize: "vertical", minHeight: "42px" }}
    />
  </div>
);

export default NoteInput;