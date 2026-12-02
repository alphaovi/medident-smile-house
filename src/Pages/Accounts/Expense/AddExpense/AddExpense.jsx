import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import Swal from "sweetalert2";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useAuth } from "../../../../Contexts/AuthContext";
import { getAllExpenseGroups } from "../../../../services/expenseGroup/expenseGroup.api";
import { getAllExpenseTypes } from "../../../../services/expenseType/expenseType.api";
import { createExpense } from "../../../../services/expense/expense.api";
import {
  getAllUsersList,
  getBankAccounts,
  getCurrentUser,
} from "../../../../services/expense/expenseForm.api";
import DateInput from "./DateInput";
import GroupSelect from "./GroupSelect";
import TypeSelect from "./TypeSelect";
import PaidBySelect, { extractEntityId } from "./PaidBySelect";
import PaidFromSelect from "./PaidFromSelect";
import AmountInput from "./AmountInput";
import NoteInput from "./NoteInput";
import {
  cardStyle,
  formStyle,
  headerStyle,
  pageWrapperStyle,
  rowStyle,
  submitButtonStyle,
} from "../../../../utils/expenseFormStyle";

const AddExpense = () => {
  const navigate = useNavigate();
  const { user: authUser } = useAuth();

  const [currentUser, setCurrentUser] = useState(authUser || null);
  const [usersList, setUsersList] = useState([]);
  const [groups, setGroups] = useState([]);
  const [allTypes, setAllTypes] = useState([]);
  const [allBanks, setAllBanks] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = useMemo(() => {
    const role = (currentUser?.role || authUser?.role || "").toLowerCase();
    return role === "admin" || role === "superadmin" || role === "super_admin";
  }, [currentUser, authUser]);

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split("T")[0],
    expenseGroup: "",
    expenseType: "",
    paidBy: extractEntityId(authUser),
    paidFrom: "",
    amount: "",
    notes: "",
  });

  useEffect(() => {
    const initData = async () => {
      const [groupList, typeList, bankList, fetchedUser] = await Promise.all([
        getAllExpenseGroups(),
        getAllExpenseTypes(),
        getBankAccounts(),
        getCurrentUser(),
      ]);

      const activeUser = fetchedUser || authUser;
      const role = (activeUser?.role || authUser?.role || "").toLowerCase();
      const adminCheck =
        role === "admin" || role === "superadmin" || role === "super_admin";

      setCurrentUser(activeUser);
      setGroups(Array.isArray(groupList) ? groupList : []);
      setAllTypes(Array.isArray(typeList) ? typeList : []);
      setAllBanks(Array.isArray(bankList) ? bankList : []);

      let finalUsers = activeUser ? [activeUser] : [];

      if (adminCheck) {
        const fetchedUsers = await getAllUsersList();
        if (fetchedUsers.length > 0) {
          const activeEmail = activeUser?.email?.toLowerCase();
          const activeId = extractEntityId(activeUser);
          const existsInList = fetchedUsers.some(
            (u) =>
              extractEntityId(u) === activeId ||
              (activeEmail && u.email?.toLowerCase() === activeEmail)
          );
          finalUsers = existsInList
            ? fetchedUsers
            : activeUser
            ? [activeUser, ...fetchedUsers]
            : fetchedUsers;
        }
      }

      setUsersList(finalUsers);

      const matchedCurrentUser =
        finalUsers.find(
          (u) =>
            extractEntityId(u) === extractEntityId(activeUser) ||
            (activeUser?.email &&
              u.email?.toLowerCase() === activeUser.email.toLowerCase())
        ) || activeUser;

      const defaultPaidById = extractEntityId(matchedCurrentUser);

      setFormData((prev) => ({
        ...prev,
        paidBy: prev.paidBy || defaultPaidById,
      }));
    };

    initData();
  }, [authUser]);

  const availableTypes = useMemo(() => {
    if (!formData.expenseGroup) return [];
    return allTypes.filter(
      (t) =>
        extractEntityId(t.expenseTypeGroup) === String(formData.expenseGroup)
    );
  }, [allTypes, formData.expenseGroup]);

  const userBanks = useMemo(() => {
    if (!formData.paidBy) return [];
    const targetUserId = String(formData.paidBy);

    const selectedUserObj =
      usersList.find((u) => extractEntityId(u) === targetUserId) ||
      (extractEntityId(currentUser) === targetUserId ? currentUser : null);

    const targetEmail = (
      selectedUserObj?.email ||
      (extractEntityId(currentUser) === targetUserId ? currentUser?.email : "")
    )?.toLowerCase();

    return allBanks.filter((bank) => {
      if (bank.isActive === false) return false;

      const bankUserId =
        extractEntityId(bank.user) || extractEntityId(bank.userId);
      const bankUserEmail = (
        bank.user?.email ||
        bank.userEmail ||
        ""
      ).toLowerCase();

      return (
        (bankUserId && bankUserId === targetUserId) ||
        (targetEmail && bankUserEmail && bankUserEmail === targetEmail)
      );
    });
  }, [allBanks, formData.paidBy, usersList, currentUser]);

  const selectedTypeObj = useMemo(
    () =>
      availableTypes.find(
        (t) => extractEntityId(t) === String(formData.expenseType)
      ),
    [availableTypes, formData.expenseType]
  );

  const handleGroupChange = (selectedGroup) => {
    setFormData((prev) => ({
      ...prev,
      expenseGroup: selectedGroup,
      expenseType: "",
    }));
  };

  const handlePaidByChange = (selectedUserId) => {
    setFormData((prev) => ({
      ...prev,
      paidBy: selectedUserId,
      paidFrom: "",
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.paidBy) {
      toast.error("Please select who paid for this expense.");
      return;
    }

    if (!formData.paidFrom) {
      toast.warning("Please select a payment source (Paid From).");
      return;
    }

    const numericAmount = Number(formData.amount);
    if (!numericAmount || numericAmount <= 0) {
      toast.warning("Please enter a valid amount greater than 0.");
      return;
    }

    const typeLabel =
      selectedTypeObj?.expenseTypeName || "selected expense type";

    Swal.fire({
      title: "Are you sure?",
      text: `Do you want to add ৳${numericAmount} under ${typeLabel}?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#6366f1",
      cancelButtonColor: "#ef4444",
      confirmButtonText: "Yes, Save it!",
      cancelButtonText: "Cancel",
      reverseButtons: true,
    }).then(async (result) => {
      if (!result.isConfirmed) return;

      setSubmitting(true);
      try {
        const payload = {
          date: formData.date
            ? new Date(formData.date).toISOString()
            : new Date().toISOString(),
          expenseGroup: formData.expenseGroup,
          expenseType: formData.expenseType,
          paidBy: formData.paidBy,
          paidFrom: formData.paidFrom,
          amount: numericAmount,
          notes: formData.notes.trim(),
        };

        const res = await createExpense(payload);

        toast.success(
          res?.message || "Expense added successfully! 🎉"
        );

        setFormData({
          date: new Date().toISOString().split("T")[0],
          expenseGroup: "",
          expenseType: "",
          paidBy: formData.paidBy,
          paidFrom: "",
          amount: "",
          notes: "",
        });

        const updatedBanks = await getBankAccounts();
        setAllBanks(Array.isArray(updatedBanks) ? updatedBanks : []);
      } catch (error) {
        const msg =
          error?.response?.data?.message ||
          error?.message ||
          "Failed to add expense! Please try again.";
        toast.error(msg);
      } finally {
        setSubmitting(false);
      }
    });
  };

  const headerContainerStyle = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  };

  const listButtonStyle = {
    backgroundColor: "#523bf7",
    color: "#ffffff",
    border: "none",
    padding: "10px 22px",
    borderRadius: "20px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
    boxShadow: "0px 4px 10px rgba(82, 59, 247, 0.25)",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "6px",
    transition: "all 0.2s ease-in-out",
  };

  return (
    <div style={pageWrapperStyle}>
      {/* Toast Container নিশ্চিত করা হলো যাতে Success এবং Error দুটোই দেখা যায় */}
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
        draggable
        theme="colored"
        style={{ zIndex: 99999 }}
      />

      <div style={cardStyle}>
        <div style={headerStyle}>
          <div style={headerContainerStyle}>
            <div>
              <h2 style={{ margin: 0, fontSize: "22px", color: "#1e293b" }}>
                Add New Expense
              </h2>
              <p
                style={{
                  margin: "5px 0 0",
                  color: "#64748b",
                  fontSize: "14px",
                }}
              >
                Fill in the details to record your expense
              </p>
            </div>

            <button
              type="button"
              style={listButtonStyle}
              onClick={() => navigate("/accounts/expense/expense-list")}
            >
              <span>+</span> Expense List
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={formStyle}>
          {/* ১ম সারি: Date */}
          <DateInput
            value={formData.date}
            onChange={(date) => setFormData((prev) => ({ ...prev, date }))}
          />

          {/* ২য় সারি: Expense Group ও Expense Type পাশাপাশি */}
          <div style={rowStyle}>
            <GroupSelect
              options={groups}
              selectedGroup={formData.expenseGroup}
              onSelectGroup={handleGroupChange}
            />

            <TypeSelect
              options={availableTypes}
              selectedType={formData.expenseType}
              onSelectType={(expenseType) =>
                setFormData((prev) => ({ ...prev, expenseType }))
              }
              isDisabled={!formData.expenseGroup}
            />
          </div>

          {/* ৩য় সারি: Paid By ও Paid From পাশাপাশি */}
          <div style={rowStyle}>
            <PaidBySelect
              isAdmin={isAdmin}
              users={usersList}
              currentUser={currentUser}
              selectedUserId={formData.paidBy}
              onSelectUser={handlePaidByChange}
            />

            <PaidFromSelect
              banks={userBanks}
              selectedBank={formData.paidFrom}
              onSelectBank={(paidFrom) =>
                setFormData((prev) => ({ ...prev, paidFrom }))
              }
              isDisabled={!formData.paidBy}
            />
          </div>

          {/* ৪র্থ সারি: Amount ও Notes পাশাপাশি */}
          <div style={rowStyle}>
            <AmountInput
              value={formData.amount}
              onChange={(amount) =>
                setFormData((prev) => ({ ...prev, amount }))
              }
            />

            <NoteInput
              value={formData.notes}
              onChange={(notes) => setFormData((prev) => ({ ...prev, notes }))}
            />
          </div>

          {/* ৫ম সারি: Submit Button */}
          <button type="submit" disabled={submitting} style={submitButtonStyle}>
            {submitting ? "Saving..." : "Save Expense"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddExpense;