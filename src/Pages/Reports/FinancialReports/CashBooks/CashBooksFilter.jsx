import React from "react";

const CashBooksFilter = ({
  fromDate,
  toDate,
  onFromDateChange,
  onToDateChange,
  onSearch,
  onReset,
  onViewDetails,
  loading,
  isDetailsActive = false,
}) => {
  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-gray-200 rounded-lg p-4 mb-6 shadow-sm print:hidden"
    >
      <div className="flex flex-wrap items-end gap-4">
        <div className="flex flex-col">
          <label className="text-sm font-medium text-gray-700 mb-1">
            From Date
          </label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => onFromDateChange(e.target.value)}
            required
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div className="flex flex-col">
          <label className="text-sm font-medium text-gray-700 mb-1">
            To Date
          </label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => onToDateChange(e.target.value)}
            required
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={loading}
            className="bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium px-5 py-2 rounded-md transition disabled:opacity-60 cursor-pointer"
          >
            {loading && !isDetailsActive ? "Loading..." : "Search"}
          </button>

          <button
            type="button"
            onClick={onReset}
            disabled={loading}
            className="bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium px-4 py-2 rounded-md transition disabled:opacity-60 cursor-pointer"
          >
            Reset
          </button>

          <button
            type="button"
            onClick={onViewDetails}
            disabled={loading}
            className={`text-sm font-medium px-5 py-2 rounded-md transition disabled:opacity-60 cursor-pointer ${
              isDetailsActive
                ? "bg-indigo-700 text-white ring-2 ring-indigo-300"
                : "bg-indigo-600 hover:bg-indigo-700 text-white"
            }`}
          >
            {loading && isDetailsActive ? "Loading..." : "Show Details"}
          </button>
        </div>
      </div>
    </form>
  );
};

export default CashBooksFilter;