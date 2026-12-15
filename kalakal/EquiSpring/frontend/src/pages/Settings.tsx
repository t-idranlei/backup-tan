import React, { useState } from "react";
import PrintStationTab from "../components/settings/PrintStationTab";
import AccountSettingsTab from "../components/settings/AccountSettingsTab";

type Tab = "print" | "account";

const Settings: React.FC = () => {
  const [tab, setTab] = useState<Tab>("print");

  const tabClass = (active: boolean) =>
    `pb-3 px-1 text-sm font-medium border-b-2 transition ${
      active
        ? "border-primary text-primary"
        : "border-transparent text-gray-500 hover:text-gray-700"
    }`;

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div>
        <p className="text-xs font-semibold text-primary tracking-wider uppercase mb-1">
          Workspace Setup
        </p>
        <h1 className="text-2xl font-semibold text-gray-800">Settings</h1>
        <p className="text-sm text-gray-500 mt-1">
          Configure print station and manage your account.
        </p>
      </div>

      <div className="border-b border-gray-200 flex gap-6">
        <button
          type="button"
          onClick={() => setTab("print")}
          className={tabClass(tab === "print")}
        >
          Print station
        </button>
        <button
          type="button"
          onClick={() => setTab("account")}
          className={tabClass(tab === "account")}
        >
          Account settings
        </button>
      </div>

      {tab === "print" && <PrintStationTab />}
      {tab === "account" && <AccountSettingsTab />}
    </div>
  );
};

export default Settings;