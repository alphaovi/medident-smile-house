import { useEffect, useState, useMemo } from "react";
import {
  Calendar,
  UserCheck,
  Search,
  MapPin,
  DollarSign,
  PackageCheck,
  Loader2,
  Map,
} from "lucide-react";
import { stateService } from "../../../../services/useStateService/useStateService";

const ClientFilterSection = ({
  fromDate,
  setFromDate,
  toDate,
  setToDate,
  selectedCustomer,
  setSelectedCustomer,
  searchCustomerText,
  setSearchCustomerText,
  paymentStatus,
  setPaymentStatus,
  orderStatus,
  setOrderStatus,
  autoAddress,
  filteredCustomers,
  isCustomerLoading,
  selectedState: externalSelectedState,
  setSelectedState: externalSetSelectedState,
}) => {
  const [states, setStates] = useState([]);
  const [isStateLoading, setIsStateLoading] = useState(false);
  const [internalSelectedState, setInternalSelectedState] = useState("");

  const selectedState =
    externalSelectedState !== undefined
      ? externalSelectedState
      : internalSelectedState;

  const setSelectedState =
    externalSetSelectedState !== undefined
      ? externalSetSelectedState
      : setInternalSelectedState;

  useEffect(() => {
    let isMounted = true;
    const fetchStates = async () => {
      setIsStateLoading(true);
      try {
        const res = await stateService.getAllStates();
        const stateList = Array.isArray(res)
          ? res
          : Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res?.states)
          ? res.states
          : [];

        if (isMounted) {
          setStates(stateList);
        }
      } catch (error) {
        console.error("Failed to load states:", error);
      } finally {
        if (isMounted) {
          setIsStateLoading(false);
        }
      }
    };

    fetchStates();
    return () => {
      isMounted = false;
    };
  }, []);

  const shortlistedCustomers = useMemo(() => {
    if (!Array.isArray(filteredCustomers)) return [];
    if (!selectedState || selectedState === "all") return filteredCustomers;

    const targetDivision = String(selectedState).trim().toLowerCase();

    return filteredCustomers.filter((customer) => {
      const customerDivision = String(
        customer.division ??
          customer.stateName ??
          customer.state?.stateName ??
          customer.state?.name ??
          customer.state ??
          ""
      )
        .trim()
        .toLowerCase();

      if (customerDivision === targetDivision) {
        return true;
      }

      const addressText =
        typeof customer.address === "string"
          ? customer.address.toLowerCase()
          : "";

      return addressText.includes(targetDivision);
    });
  }, [filteredCustomers, selectedState]);

  return (
    <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-6 w-full">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* FROM DATE */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-600 tracking-wider flex items-center gap-2">
            <Calendar className="w-4 h-4 text-blue-600" /> FROM DATE
          </label>
          <input
            type="date"
            value={fromDate}
            onClick={(e) => e.target.showPicker?.()}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:border-blue-500 transition-all cursor-pointer"
          />
        </div>

        {/* TO DATE */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-600 tracking-wider flex items-center gap-2">
            <Calendar className="w-4 h-4 text-blue-600" /> TO DATE
          </label>
          <input
            type="date"
            value={toDate}
            onClick={(e) => e.target.showPicker?.()}
            onChange={(e) => setToDate(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:border-blue-500 transition-all cursor-pointer"
          />
        </div>

        {/* STATE / DIVISION FILTER */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-600 tracking-wider flex items-center gap-2">
             STATE / DIVISION
          </label>
          <div className="relative">
            <select
              value={selectedState}
              onChange={(e) => {
                setSelectedState(e.target.value);
                setSelectedCustomer("");
              }}
              disabled={isStateLoading}
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:border-blue-500 transition-all cursor-pointer disabled:opacity-60"
            >
              <option value="">
                {isStateLoading ? "Loading states..." : "All States / Divisions"}
              </option>
              {states.map((st, idx) => {
                const stateLabel = st.stateName ?? st.name ?? "";
                const stateValue = stateLabel || st._id || st.id || idx;
                return (
                  <option key={st._id ?? st.id ?? stateValue ?? idx} value={stateValue}>
                    {stateLabel}
                  </option>
                );
              })}
            </select>
            {isStateLoading && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none flex items-center gap-1.5 text-xs text-blue-600 font-semibold bg-white px-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading...
              </div>
            )}
          </div>
        </div>

        {/* CUSTOMER SELECT & SEARCH */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-600 tracking-wider flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-blue-600" /> CUSTOMER (
              {shortlistedCustomers.length})
            </label>
            <div className="relative flex items-center">
              <Search className="w-3 h-3 text-slate-400 absolute left-2.5 pointer-events-none" />
              <input
                type="text"
                placeholder="Search name/ID..."
                value={searchCustomerText}
                onChange={(e) => setSearchCustomerText(e.target.value)}
                className="w-36 bg-slate-100 border border-slate-200 rounded-lg pl-7 pr-2 py-1 text-[11px] text-slate-700 focus:outline-none focus:border-blue-500 transition-all"
              />
            </div>
          </div>
          <div className="relative">
            <select
              value={selectedCustomer}
              onChange={(e) => setSelectedCustomer(e.target.value)}
              disabled={isCustomerLoading}
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:border-blue-500 transition-all cursor-pointer disabled:opacity-60"
            >
              <option value="" disabled hidden>
                {isCustomerLoading
                  ? "Loading customers..."
                  : "-- Select Customer --"}
              </option>
              {shortlistedCustomers.map((c) => (
                <option key={c._id ?? c.id} value={c._id ?? c.id}>
                  {c.name} {c.id ? `(${c.id})` : c.customId ? `(${c.customId})` : ""}
                </option>
              ))}
            </select>
            {isCustomerLoading && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none flex items-center gap-1.5 text-xs text-blue-600 font-semibold bg-white px-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading...
              </div>
            )}
          </div>
        </div>

        {/* AUTO ADDRESS */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-600 tracking-wider flex items-center gap-2">
            <MapPin className="w-4 h-4 text-blue-600" /> ADDRESS (AUTO FILLED)
          </label>
          <input
            type="text"
            readOnly
            value={autoAddress}
            className="w-full bg-slate-100 border border-slate-200 rounded-2xl px-4 py-2.5 text-sm font-medium text-slate-500 cursor-not-allowed italic"
          />
        </div>

        {/* PAYMENT STATUS */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-600 tracking-wider flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-blue-600" /> PAYMENT STATUS
          </label>
          <select
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value)}
            className="w-full bg-amber-50 border border-amber-300 rounded-2xl px-4 py-2.5 text-sm font-bold text-amber-900 focus:outline-none focus:border-amber-500 transition-all cursor-pointer"
          >
            <option value="all">ALL</option>
            <option value="paid">PAID</option>
            <option value="unpaid">UNPAID</option>
          </select>
        </div>

        {/* ORDER STATUS */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-600 tracking-wider flex items-center gap-2">
            <PackageCheck className="w-4 h-4 text-blue-600" /> ORDER STATUS
          </label>
          <select
            value={orderStatus}
            onChange={(e) => setOrderStatus(e.target.value)}
            className="w-full bg-blue-50 border border-blue-200 rounded-2xl px-4 py-2.5 text-sm font-bold text-blue-900 focus:outline-none focus:border-blue-500 transition-all cursor-pointer"
          >
            <option value="all">ALL</option>
            <option value="pending">PENDING</option>
            <option value="approved">APPROVED</option>
            <option value="delivered">DELIVERED</option>
          </select>
        </div>
      </div>
    </div>
  );
};

export default ClientFilterSection;