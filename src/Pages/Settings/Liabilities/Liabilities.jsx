import  { useState } from "react";
import { Layers, FolderTree, Tag } from "lucide-react";
import LiabilityGroupPage from "./LiabilityGroup/LiabilityGroupPage";
import LiabilitySubgroupPage from "./LiabilitySubgroup/LiabilitySubgroupPage";
import LiabilitySourcePage from "./LiabelitySource/LiabilitySourcePage";

const Liabilities = () => {
  const [activeTab, setActiveTab] = useState("group");

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-5">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">
            Liability Category Settings
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Configure Liability Groups, Sub-Groups & Sources for Loans, Bills & Payables
          </p>
        </div>

        <div className="inline-flex flex-wrap rounded-lg bg-slate-100 p-1 border border-slate-200 gap-1">
          <button
            type="button"
            onClick={() => setActiveTab("group")}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-sm font-medium transition-all ${
              activeTab === "group"
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-slate-600 hover:text-slate-800"
            }`}
          >
            <Layers className="w-4 h-4" />
            Liability Groups
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("subgroup")}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-sm font-medium transition-all ${
              activeTab === "subgroup"
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-slate-600 hover:text-slate-800"
            }`}
          >
            <FolderTree className="w-4 h-4" />
            Liability Sub-Groups
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("source")}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-sm font-medium transition-all ${
              activeTab === "source"
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-slate-600 hover:text-slate-800"
            }`}
          >
            <Tag className="w-4 h-4" />
            Liability Sources
          </button>
        </div>
      </div>

      <div>
        {activeTab === "group" && <LiabilityGroupPage />}
        {activeTab === "subgroup" && <LiabilitySubgroupPage />}
        {activeTab === "source" && <LiabilitySourcePage />}
      </div>
    </div>
  );
};

export default Liabilities;